import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryMath,
  AutoMovieGeometryPhysicalHull,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import {
  AutoMovieHumanDefaultHumanoidRom,
} from "../../../rom/AutoMovieHumanDefaultHumanoidRom";
import { AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieHumanoidRestFrame } from "../../../rom/AutoMovieHumanoidRestFrame";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieHumanCanonicalSolids,
  IAutoMovieJointAxes,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanJointStrengthPerson } from "../../joint/read-human-joint-strength/IHumanJointStrengthPerson";
import { readHumanJointStrength } from "../../joint/read-human-joint-strength/readHumanJointStrength";
import { humanCanonicalSolidsBuild } from "../canonical-solids/humanCanonicalSolidsBuild";

/**
 * Build the physical profile for a complete stock joint map at the canonical
 * T-pose. The shape set contains visible-body ring hulls and hand capsules.
 * Admitted foot supports are separate simulation-only contact shapes; they
 * contribute no mass. The profile combines segment inertias and sets joint
 * limits and drives on the canonical rest frames.
 *
 * @param joints Parent-first canonical rest joints, with centres, radii and
 *   any heel planes in metres.
 * @param mass Positive body mass in kilograms used to distribute segment
 *   masses.
 * @param id Identity carried by the returned profile.
 * @param person Sex, height in metres and mass in kilograms used by the
 *   joint-strength model.
 * @returns Segment shapes, mass properties, mechanical joints and explicit
 *   self-contact exclusions for the canonical body.
 * @throws If a canonical joint referenced by the profile or a required
 *   segment collider is missing.
 */
export function humanCanonicalProfileBuild(
  joints: ReadonlyMap<string, IAutoMovieHumanCanonicalSolids.IJoint>,
  mass: number,
  id: string,
  person: IHumanJointStrengthPerson,
): IAutoMoviePhysicalProfile {
  function j(name: string): IAutoMovieHumanCanonicalSolids.IJoint {
    const found: IAutoMovieHumanCanonicalSolids.IJoint | undefined =
      joints.get(name);
    if (found === undefined)
      throw new Error(`The polygon profile needs the joint ${name}`);
    return found;
  }
  const hulls: ReturnType<
    typeof AutoMovieGeometryPhysicalHull.createShapeFactory
  > = AutoMovieGeometryPhysicalHull.createShapeFactory();
  const identity: IAutoMovieQuaternion = hulls.rotation;
  function at(name: string): IAutoMovieVector3 {
    return j(name).position;
  }
  // A rig bone's origin is its joint; the toes bone sits at the hallux's root.
  function origin(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return at(bone.replace(/Toes$/u, "HalluxProximal"));
  }
  const parts: Map<AutoMovieHumanoidBone, IPart[]> = new Map();
  function put(bone: AutoMovieHumanoidBone, part: IPart): void {
    parts.set(bone, [...(parts.get(bone) ?? []), part]);
  }
  for (const solid of humanCanonicalSolidsBuild(joints))
    put(solid.carrier, {
      shape: hulls.shape(
        solid.id,
        "skin",
        hulls.offset(
          (): IAutoMovieVector3 => solid.centre,
          (): IAutoMovieVector3 => origin(solid.carrier),
        ),
        solid.points,
      ),
      volume: solid.volume,
      inertia: solid.inertia,
      inertiaRotation: solid.inertiaRotation,
    });
  // A phalanx between two joints ends in the joints' balls; a distal one
  // ends with its cap on the fingertip.
  function capsule(
    bone: AutoMovieHumanoidBone,
    from: IAutoMovieVector3,
    end: IAutoMovieVector3,
    radius: number,
    tip: boolean,
  ): void {
    const span: number = AutoMovieGeometryVector3.length(
      AutoMovieGeometryVector3.subtract(end, from),
    );
    const inward: number = tip ? Math.min(radius, span) : 0;
    const to: IAutoMovieVector3 =
      span > 1e-9
        ? AutoMovieGeometryVector3.subtract(
            end,
            AutoMovieGeometryVector3.scale(
              AutoMovieGeometryVector3.subtract(end, from),
              inward / span,
            ),
          )
        : end;
    const axis: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(to, from);
    const length: number = AutoMovieGeometryVector3.length(axis);
    const rotation: IAutoMovieQuaternion =
      length > 1e-9
        ? AutoMovieGeometryMath.rotationBetween({ x: 0, y: 1, z: 0 }, axis)
        : identity;
    const full: number = length + 2 * radius;
    const transverse: number = (3 * radius * radius + full * full) / 12;
    put(bone, {
      shape: {
        id: "body",
        material: "skin",
        transform: {
          position: AutoMovieGeometryVector3.subtract(
            AutoMovieGeometryVector3.scale(
              AutoMovieGeometryVector3.add(from, to),
              0.5,
            ),
            origin(bone),
          ),
          rotation,
        },
        kind: "capsule",
        radius,
        halfLength: length / 2,
      },
      volume:
        Math.PI * radius * radius * length + (4 / 3) * Math.PI * AutoMovieGeometryMath.pow(radius, 3),
      inertia: { x: transverse, y: (radius * radius) / 2, z: transverse },
      inertiaRotation: rotation,
    });
  }

  const parentOf: Partial<
    Record<AutoMovieHumanoidBone, AutoMovieHumanoidBone>
  > = {
    spine: "hips",
    chest: "spine",
    neck: "chest",
    head: "neck",
  };
  // Each group of rig bones shares one Dempster share by collider volume.
  const groups: IBuildGroup[] = [
    { share: 0.142, bones: ["hips"] },
    { share: 0.139, bones: ["spine"] },
    { share: 0.216, bones: ["chest"] },
    { share: 0.081 - 0.0694, bones: ["neck"] },
    { share: 0.0694, bones: ["head"] },
  ];
  const hands: AutoMovieHumanoidBone[][] = [];
  const soles: Map<AutoMovieHumanoidBone, IAutoMoviePhysicalShape> =
    new Map();
  for (const side of ["left", "right"] as const) {
    function b(name: string): AutoMovieHumanoidBone {
      return `${side}${name}` as AutoMovieHumanoidBone;
    }
    const hand: AutoMovieHumanoidBone[] = [b("Hand")];
    for (const chain of DIGITS)
      chain.forEach((name: string, i: number): void => {
        const joint: IAutoMovieHumanCanonicalSolids.IJoint = j(b(name));
        const next: string | undefined = chain[i + 1];
        capsule(
          b(name),
          joint.position,
          next === undefined ? (joint.tip ?? joint.position) : at(b(next)),
          joint.radius,
          next === undefined && joint.tip !== null,
        );
        parentOf[b(name)] = i === 0 ? b("Hand") : b(chain[i - 1]!);
        hand.push(b(name));
      });
    hands.push(hand);
    parentOf[b("UpperArm")] = "chest";
    parentOf[b("LowerArm")] = b("UpperArm");
    parentOf[b("Hand")] = b("LowerArm");
    parentOf[b("UpperLeg")] = "hips";
    parentOf[b("LowerLeg")] = b("UpperLeg");
    parentOf[b("Foot")] = b("LowerLeg");
    parentOf[b("Toes")] = b("Foot");
    const flexion: IAutoMoviePhysicalJointAxis | undefined = axesOf(
      b("Foot"),
      0,
      person,
      (): number => 0,
    ).find(
      (axis: IAutoMoviePhysicalJointAxis): boolean =>
        axis.channel === `${b("Foot")}.flexion`,
    );
    const sole: IAutoMoviePhysicalShape | undefined =
      flexion === undefined
        ? undefined
        : soleOf(side, parts.get(b("Foot")) ?? [], flexion.axis);
    if (sole !== undefined) soles.set(b("Foot"), sole);
    groups.push(
      { share: 0.028, bones: [b("UpperArm")] },
      { share: 0.016, bones: [b("LowerArm")] },
      { share: 0.006, bones: hand },
      { share: 0.1, bones: [b("UpperLeg")] },
      { share: 0.0465, bones: [b("LowerLeg")] },
      { share: 0.0145, bones: [b("Foot"), b("Toes")] },
    );
  }

  const segments: IAutoMoviePhysicalSegment[] = [];
  for (const group of groups) {
    const members: IPart[][] = group.bones.map(
      (bone: AutoMovieHumanoidBone): IPart[] => {
        const found: IPart[] | undefined = parts.get(bone);
        if (found === undefined)
          throw new Error(`The polygon profile has no collider on ${bone}`);
        return found;
      },
    );
    const density: number =
      (group.share * mass) /
      members
        .flat()
        .reduce((sum: number, part: IPart): number => sum + part.volume, 0);
    group.bones.forEach(
      (bone: AutoMovieHumanoidBone, index: number): void => {
        const whole: IAutoMovieCombinePhysicalMassProperties.IPart =
          AutoMovieGeometryPhysics.combineMassProperties(
            members[index]!.map(
              (
                part: IPart,
              ): IAutoMovieCombinePhysicalMassProperties.IPart => ({
                mass: density * part.volume,
                centerOfMass: part.shape.transform.position,
                inertia: AutoMovieGeometryVector3.scale(
                  part.inertia,
                  density * part.volume,
                ),
                inertiaRotation: part.inertiaRotation,
              }),
            ),
          );
        segments.push({
          bone,
          neutral: { position: origin(bone), rotation: identity },
          mass: whole.mass,
          centerOfMass: whole.centerOfMass,
          inertia: whole.inertia,
          inertiaRotation: whole.inertiaRotation,
          shapes: members[index]!.map(
            (part: IPart): IAutoMoviePhysicalShape => part.shape,
          ),
          ...(soles.has(bone) ? { contactShapes: [soles.get(bone)!] } : {}),
        });
      },
    );
  }

  const childrenByBone: Map<AutoMovieHumanoidBone, AutoMovieHumanoidBone[]> =
    new Map();
  for (const child of Object.keys(parentOf) as AutoMovieHumanoidBone[]) {
    const parent: AutoMovieHumanoidBone = parentOf[child]!;
    const list: AutoMovieHumanoidBone[] | undefined =
      childrenByBone.get(parent);
    if (list === undefined) childrenByBone.set(parent, [child]);
    else list.push(child);
  }
  const segmentByBone: Map<string, IAutoMoviePhysicalSegment> = new Map();
  for (const s of segments) segmentByBone.set(s.bone, s);
  function children(bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone[] {
    return childrenByBone.get(bone) ?? [];
  }
  const downstreamCache: Map<AutoMovieHumanoidBone, number> = new Map();
  function downstream(bone: AutoMovieHumanoidBone): number {
    const cached: number | undefined = downstreamCache.get(bone);
    if (cached !== undefined) return cached;
    let sum: number = segmentByBone.get(bone)!.mass;
    for (const c of children(bone)) sum += downstream(c);
    downstreamCache.set(bone, sum);
    return sum;
  }
  // The moment of inertia of a joint's subtree about one of its axes through
  // its pivot, at the T-pose the axes are read on: each segment's principal
  // moments projected onto the axis, plus its mass at its centre's distance
  // from the axis (the parallel-axis theorem).
  function inertiaAbout(
    child: AutoMovieHumanoidBone,
    letter: IAutoMoviePhysicalJointAxis["axis"],
  ): number {
    const pivot: IAutoMovieVector3 = origin(child);
    const axis: IAutoMovieVector3 = {
      x: letter === "x" ? 1 : 0,
      y: letter === "y" ? 1 : 0,
      z: letter === "z" ? 1 : 0,
    };
    function of(bone: AutoMovieHumanoidBone): number {
      const s: IAutoMoviePhysicalSegment = segmentByBone.get(bone)!;
      const principal: IAutoMovieVector3 =
        AutoMovieGeometryQuaternion.rotateVector(
          AutoMovieGeometryQuaternion.inverse(
            AutoMovieGeometryQuaternion.multiply(
              s.neutral.rotation,
              s.inertiaRotation,
            ),
          ),
          axis,
        );
      const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        AutoMovieGeometryVector3.add(
          s.neutral.position,
          AutoMovieGeometryQuaternion.rotateVector(
            s.neutral.rotation,
            s.centerOfMass,
          ),
        ),
        pivot,
      );
      const along: number = AutoMovieGeometryVector3.dot(arm, axis);
      return (
        s.inertia.x * principal.x * principal.x +
        s.inertia.y * principal.y * principal.y +
        s.inertia.z * principal.z * principal.z +
        s.mass * (AutoMovieGeometryVector3.dot(arm, arm) - along * along) +
        children(bone).reduce(
          (sum: number, c: AutoMovieHumanoidBone): number => sum + of(c),
          0,
        )
      );
    }
    return of(child);
  }
  const links: IAutoMoviePhysicalJoint[] = (
    Object.keys(parentOf) as AutoMovieHumanoidBone[]
  ).map((child: AutoMovieHumanoidBone): IAutoMoviePhysicalJoint => {
    const parent: AutoMovieHumanoidBone = parentOf[child]!;
    return {
      id: child,
      parent,
      child,
      parentFrame: {
        position: AutoMovieGeometryVector3.subtract(
          origin(child),
          origin(parent),
        ),
        rotation: identity,
      },
      childFrame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      axes: axesOf(child, 50 * downstream(child), person, (letter) =>
        inertiaAbout(child, letter),
      ),
      ...orderOf(child),
    };
  });
  const total: number = segments.reduce(
    (sum: number, s: IAutoMoviePhysicalSegment): number => sum + s.mass,
    0,
  );
  return {
    id,
    mass: total,
    centerOfMass: segments.reduce(
      (
        sum: IAutoMovieVector3,
        s: IAutoMoviePhysicalSegment,
      ): IAutoMovieVector3 =>
        AutoMovieGeometryVector3.add(
          sum,
          AutoMovieGeometryVector3.scale(
            AutoMovieGeometryVector3.add(s.neutral.position, s.centerOfMass),
            s.mass / total,
          ),
        ),
      { x: 0, y: 0, z: 0 },
    ),
    segments,
    joints: links,
    collisionExclusions: [
      ...links.map(
        (
          jt: IAutoMoviePhysicalJoint,
        ): { a: string; b: string; reason: string } => ({
          a: jt.parent,
          b: jt.child,
          reason: "adjacent polygon modules overlap at their shared joint",
        }),
      ),
      // The shoulder lies inside the chest's girth, so a hanging upper
      // arm's root crosses the ring the chest shares with the abdomen
      // below it, whatever the abduction short of a raised arm.
      ...(["left", "right"] as const).map(
        (
          side: "left" | "right",
        ): { a: string; b: string; reason: string } => ({
          a: "spine",
          b: `${side}UpperArm`,
          reason:
            "the upper arm's root crosses the trunk ring the chest shares with the abdomen at the shoulder",
        }),
      ),
      // The hips sit closer together than a thigh's root is wide, so the
      // two roots cross the midline at any abduction; the shanks still
      // meet each other and the other thigh.
      {
        a: "leftUpperLeg",
        b: "rightUpperLeg",
        reason: "both thigh roots cross the midline between the hip joints",
      },
      // The thumb's carpometacarpal joint sits on the trapezium at the
      // wrist, so the metacarpal's base meets the forearm's distal end
      // across the wrist's flexion, as when a hand opens flat on a bent
      // wrist.
      ...(["left", "right"] as const).map(
        (
          side: "left" | "right",
        ): { a: string; b: string; reason: string } => ({
          a: `${side}LowerArm`,
          b: `${side}ThumbMetacarpal`,
          reason:
            "the thumb's carpometacarpal joint sits at the wrist, so the metacarpal's base meets the forearm's distal end across the wrist's range",
        }),
      ),
      ...hands.flatMap((hand: AutoMovieHumanoidBone[]) =>
        hand.flatMap((a: AutoMovieHumanoidBone, i: number) =>
          hand
            .slice(i + 1)
            .filter(
              (c: AutoMovieHumanoidBone): boolean =>
                parentOf[c] !== a && parentOf[a] !== c,
            )
            .map(
              (
                c: AutoMovieHumanoidBone,
              ): { a: string; b: string; reason: string } => ({
                a,
                b: c,
                reason:
                  "the palm and digits of one hand touch at rest; finger contact is the grasp's",
              }),
            ),
        ),
      ),
    ],
    materials: [
      {
        id: "skin",
        friction: 0.7,
        restitution: 0,
        compliance: 0,
        damping: 0,
      },
    ],
    provenance:
      "Polygon-man contact profile: convex hulls of the drawn ring points with capsule phalanges, Dempster segment masses (Winter table 4.1), uniform-solid collider inertia.",
  };
}

interface IBuildGroup {
  share: number;
  bones: AutoMovieHumanoidBone[];
}

/**
 * One collider of a segment with the uniform solid's properties about its own
 * centre.
 */
interface IPart {
  /**
   * The collider, its transform in the segment's frame.
   */
  shape: IAutoMoviePhysicalShape;

  /**
   * Volume, cubic metres.
   */
  volume: number;

  /**
   * Principal moments per unit mass, square metres.
   */
  inertia: IAutoMovieVector3;

  /**
   * Rotation from the principal frame to the segment's frame.
   */
  inertiaRotation: IAutoMovieQuaternion;
}

/**
 * One foot hull vertex in the foot's frame, with the region its hull belongs
 * to.
 */
interface ISoleVertex {
  /**
   * The vertex, metres, in the foot's frame.
   */
  point: IAutoMovieVector3;

  /**
   * Whether it is the heel hull's; the forefoot hull's otherwise.
   */
  heel: boolean;
}

/**
 * The heel and forefoot vertices a sole's bottom face passes through.
 */
interface ISoleTangent {
  heel: IAutoMovieVector3;
  fore: IAutoMovieVector3;
}

/**
 * A foot's simulation-only sole: a thin box whose bottom face is the plane
 * along the ankle's flexion axis that touches the heel hull and the forefoot
 * hull from below, their lower common tangent. It is the plane the standing
 * handoff turns the foot onto the floor about that axis, so the sole lands
 * flat. The box spans heel to ball between the two tangent points and the foot
 * hulls' own medial-lateral extent, and rises to the nearer hull's centroid,
 * inside the drawn foot. Its bottom gives a planted foot a face on the floor
 * where the drawn hulls touch only at a vertex each, so it cannot roll about
 * the line between them.
 * Parameter side: The foot's side.
 * Parameter parts: The foot bone's colliders.
 * Parameter axis: The ankle's flexion axis letter, in the foot's rest frame.
 * Returns: The sole box, or undefined without both a heel and a forefoot hull.
 */
function soleOf(
  side: "left" | "right",
  parts: readonly IPart[],
  axis: "x" | "y" | "z",
): IAutoMoviePhysicalShape | undefined {
  const lateral: IAutoMovieVector3 = {
    x: axis === "x" ? 1 : 0,
    y: axis === "y" ? 1 : 0,
    z: axis === "z" ? 1 : 0,
  };
  const up: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
    AutoMovieGeometryVector3.subtract(
      { x: 0, y: 1, z: 0 },
      AutoMovieGeometryVector3.scale(lateral, lateral.y),
    ),
  );
  const forward: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(up, lateral);
  const vertices: ISoleVertex[] = [];
  const centroids: IAutoMovieVector3[] = [];
  for (const part of parts) {
    const shape: IAutoMoviePhysicalShape = part.shape;
    const heel: boolean =
      shape.id === `${side}Subtalar` || shape.id.startsWith(`${side}Subtalar.`);
    const fore: boolean =
      shape.id === `${side}Midfoot` || shape.id.startsWith(`${side}Midfoot.`);
    if (shape.kind !== "hull" || (!heel && !fore)) continue;
    const points: IAutoMovieVector3[] = shape.points.map(
      (point: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieGeometryPhysics.preparePhysicalSupportPoint(point)(
          shape.transform,
        ),
    );
    for (const point of points) vertices.push({ point, heel });
    centroids.push(
      AutoMovieGeometryVector3.scale(
        points.reduce(
          (
            sum: IAutoMovieVector3,
            point: IAutoMovieVector3,
          ): IAutoMovieVector3 => AutoMovieGeometryVector3.add(sum, point),
          { x: 0, y: 0, z: 0 },
        ),
        1 / points.length,
      ),
    );
  }
  const heels: ISoleVertex[] = vertices.filter(
    (v: ISoleVertex): boolean => v.heel,
  );
  const fores: ISoleVertex[] = vertices.filter(
    (v: ISoleVertex): boolean => !v.heel,
  );
  if (heels.length === 0 || fores.length === 0) return undefined;
  // The lower common tangent in the sagittal plane: precompute (s, h) once
  // and filter candidates to the 2D lower convex chain of each group before
  // verifying against all vertices (O(N log N) instead of O(N^3)).
  const fx: number = forward.x;
  const fy: number = forward.y;
  const fz: number = forward.z;
  const ux: number = up.x;
  const uy: number = up.y;
  const uz: number = up.z;
  function s(p: IAutoMovieVector3): number {
    return p.x * fx + p.y * fy + p.z * fz;
  }
  function h(p: IAutoMovieVector3): number {
    return p.x * ux + p.y * uy + p.z * uz;
  }
  const vCount: number = vertices.length;
  const vs: Float64Array = new Float64Array(vCount);
  const vh: Float64Array = new Float64Array(vCount);
  const heelIdx: number[] = [];
  const foreIdx: number[] = [];
  for (let i: number = 0; i < vCount; ++i) {
    const p: IAutoMovieVector3 = vertices[i]!.point;
    vs[i] = p.x * fx + p.y * fy + p.z * fz;
    vh[i] = p.x * ux + p.y * uy + p.z * uz;
    if (vertices[i]!.heel) heelIdx.push(i);
    else foreIdx.push(i);
  }
  function lowerChain(indices: number[]): number[] {
    indices.sort(
      (i: number, j: number): number => vs[i]! - vs[j]! || vh[i]! - vh[j]!,
    );
    const chain: number[] = [];
    for (let k: number = 0; k < indices.length; ++k) {
      const idx: number = indices[k]!;
      const sx: number = vs[idx]!;
      const sy: number = vh[idx]!;
      while (chain.length >= 2) {
        const i1: number = chain[chain.length - 2]!;
        const i2: number = chain[chain.length - 1]!;
        const dx1: number = vs[i2]! - vs[i1]!;
        const dy1: number = vh[i2]! - vh[i1]!;
        const dx2: number = sx - vs[i1]!;
        const dy2: number = sy - vh[i1]!;
        const cross: number = dx1 * dy2 - dy1 * dx2;
        const scale: number =
          (dx1 * dx1 + dy1 * dy1) + (dx2 * dx2 + dy2 * dy2);
        // Keep collinear / near-collinear boundary points within tolerance.
        if (cross < -1e-11 * scale) chain.pop();
        else break;
      }
      chain.push(idx);
    }
    return chain;
  }
  const heelLower: number[] = lowerChain(heelIdx);
  const foreLower: number[] = lowerChain(foreIdx);
  let best: ISoleTangent | undefined;
  let span: number = 0;
  for (let hi: number = 0; hi < heelLower.length; ++hi) {
    const ai: number = heelLower[hi]!;
    const as: number = vs[ai]!;
    const ah: number = vh[ai]!;
    for (let fi: number = 0; fi < foreLower.length; ++fi) {
      const bi: number = foreLower[fi]!;
      const ds: number = vs[bi]! - as;
      const dh: number = vh[bi]! - ah;
      const length: number = Math.hypot(ds, dh);
      if (length <= span) continue;
      const sign: number = Math.sign(ds);
      const limit: number = -64 * Number.EPSILON * length * length;
      let below: boolean = false;
      for (let vi: number = 0; vi < vCount; ++vi) {
        if ((ds * (vh[vi]! - ah) - dh * (vs[vi]! - as)) * sign < limit) {
          below = true;
          break;
        }
      }
      if (below) continue;
      best = { heel: vertices[ai]!.point, fore: vertices[bi]!.point };
      span = length;
    }
  }
  if (best === undefined) return undefined;
  const along: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
    AutoMovieGeometryVector3.add(
      AutoMovieGeometryVector3.scale(forward, s(best.fore) - s(best.heel)),
      AutoMovieGeometryVector3.scale(up, h(best.fore) - h(best.heel)),
    ),
  );
  let normal: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(along, lateral);
  if (AutoMovieGeometryVector3.dot(normal, up) < 0)
    normal = AutoMovieGeometryVector3.scale(normal, -1);
  const widths: number[] = vertices.map((v: ISoleVertex): number =>
    AutoMovieGeometryVector3.dot(v.point, lateral),
  );
  const low: number = Math.min(...widths);
  const high: number = Math.max(...widths);
  const thickness: number = Math.min(
    ...centroids.map((c: IAutoMovieVector3): number =>
      AutoMovieGeometryVector3.dot(
        AutoMovieGeometryVector3.subtract(c, best!.heel),
        normal,
      ),
    ),
  );
  if (thickness <= 0 || high <= low) return undefined;
  const base: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    best.heel,
    AutoMovieGeometryVector3.scale(
      lateral,
      (low + high) / 2 - AutoMovieGeometryVector3.dot(best.heel, lateral),
    ),
  );
  const centre: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    base,
    AutoMovieGeometryVector3.add(
      AutoMovieGeometryVector3.scale(along, span / 2),
      AutoMovieGeometryVector3.scale(normal, thickness / 2),
    ),
  );
  // The box's local Y is the sole's normal and its local X the flexion axis
  // (either way along it: the box is symmetric), so the second turn is about
  // the normal and never a half turn.
  const tilt: IAutoMovieQuaternion = AutoMovieGeometryMath.rotationBetween(
    { x: 0, y: 1, z: 0 },
    normal,
  );
  const turned: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(tilt, {
    x: 1,
    y: 0,
    z: 0,
  });
  const rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    AutoMovieGeometryMath.rotationBetween(
      turned,
      AutoMovieGeometryVector3.scale(
        lateral,
        AutoMovieGeometryVector3.dot(turned, lateral) < 0 ? -1 : 1,
      ),
    ),
    tilt,
  );
  return {
    id: `${side}Sole`,
    material: "skin",
    kind: "box",
    halfExtents: { x: (high - low) / 2, y: thickness / 2, z: span / 2 },
    transform: { position: centre, rotation },
  };
}

/**
 * The four fingers, by rig name.
 */
const FINGERS: readonly string[] = ["Index", "Middle", "Ring", "Little"];

/**
 * Every digit's phalanx chain from the hand outward, by rig name.
 */
const DIGITS: readonly (readonly string[])[] = [
  ["ThumbMetacarpal", "ThumbProximal", "ThumbDistal"],
  ...FINGERS.map((d: string): string[] => [
    `${d}Proximal`,
    `${d}Intermediate`,
    `${d}Distal`,
  ]),
];

/**
 * The joint frame's axis a clinical axis turns about: its dominant rig letter,
 * as `axesOf` reads it.
 */
function letterOf(d: IAutoMovieVector3): IAutoMoviePhysicalJointAxis["axis"] {
  return Math.abs(d.x) >= Math.abs(d.y) && Math.abs(d.x) >= Math.abs(d.z)
    ? "x"
    : Math.abs(d.y) >= Math.abs(d.z)
      ? "y"
      : "z";
}

/**
 * The joint's sequential chart: its three clinical axes' letters in the order
 * the rig composes them (`jointToQuaternion`): flexion, abduction, twist for
 * the declared ISB order, abduction, flexion, twist for a distal twist, and
 * twist, abduction, flexion otherwise. Absent when two clinical axes share a
 * letter, which leaves the independent coordinates.
 */
function orderOf(
  bone: AutoMovieHumanoidBone,
): Pick<IAutoMoviePhysicalJoint, "order"> {
  const axes: IAutoMovieJointAxes =
    AutoMovieGeometryHumanoidJointAxes[bone] ?? AutoMovieGeometryDefaultJointAxes;
  const flexion: IAutoMoviePhysicalJointAxis["axis"] = letterOf(axes.flexion);
  const abduction: IAutoMoviePhysicalJointAxis["axis"] = letterOf(
    axes.abduction,
  );
  const twist: IAutoMoviePhysicalJointAxis["axis"] = letterOf(axes.twist);
  const order: IAutoMoviePhysicalJointAxis["axis"][] =
    axes.rotationOrder === "flexion-abduction-twist"
      ? [flexion, abduction, twist]
      : axes.twistPlacement === "distal"
        ? [abduction, flexion, twist]
        : [twist, abduction, flexion];
  return new Set(order).size === 3 ? { order } : {};
}

/**
 * The physical axes of one joint from its clinical ranges, read onto the T-pose
 * rig, each drive critically damped on the subtree it turns.
 */
function axesOf(
  bone: AutoMovieHumanoidBone,
  torque: number,
  person: IHumanJointStrengthPerson,
  inertia: (letter: IAutoMoviePhysicalJointAxis["axis"]) => number,
): IAutoMoviePhysicalJointAxis[] {
  const rom = AutoMovieHumanDefaultHumanoidRom[bone];
  const axes: IAutoMovieJointAxes =
    AutoMovieGeometryHumanoidJointAxes[bone] ?? AutoMovieGeometryDefaultJointAxes;
  const out: IAutoMoviePhysicalJointAxis[] = [];
  for (const clinical of ["flexion", "abduction", "twist"] as const) {
    const range = rom?.[clinical];
    if (range === null || range === undefined) continue;
    const d: IAutoMovieVector3 = axes[clinical];
    const letter: IAutoMoviePhysicalJointAxis["axis"] = letterOf(d);
    if (
      out.some((a: IAutoMoviePhysicalJointAxis): boolean => a.axis === letter)
    )
      continue;
    const sign: number = Math.sign(d[letter]);
    const frame = AutoMovieHumanoidRestFrame[bone]?.[clinical];
    const rigAngle = AutoMovieCoreKinematics.prepareToRigAngle(frame);
    function physical(c: number): number {
      return (
        (sign * rigAngle(c)! * Math.PI) / 180
      );
    }
    const ends: number[] = [physical(range.min), physical(range.max)].sort(
      (a: number, b: number): number => a - b,
    );
    const coordinateSign: 1 | -1 = (sign * (frame?.sign ?? 1)) as 1 | -1;
    // A measured motion's peak torque drives toward that end of the axis;
    // the drive's stiffness is their mean (SIMBICON: torque limited to kp;
    // Yin, Loken and van de Panne 2007, Section 7), and its damping the
    // critical one on the subtree's moment of inertia I about the axis,
    // kd = 2 sqrt(kp I), so the joint's second-order response has damping
    // ratio one and tracks without overshoot (Ogata, Modern Control
    // Engineering, Section 5-3).
    const measured = readHumanJointStrength(person, bone, clinical);
    const up: number = measured
      ? coordinateSign > 0
        ? measured.toMaximum
        : measured.toMinimum
      : torque;
    const down: number = measured
      ? coordinateSign > 0
        ? measured.toMinimum
        : measured.toMaximum
      : torque;
    const stiffness: number = (up + down) / 2;
    out.push({
      axis: letter,
      minimum: Math.max(-Math.PI, ends[0]!),
      maximum: Math.min(Math.PI, ends[1]!),
      stiffness,
      damping: 2 * Math.sqrt(stiffness * inertia(letter)),
      maximumTorque: up,
      ...(down !== up ? { reverseTorque: down } : {}),
      channel: `${bone}.${clinical}`,
      coordinateSign,
    });
  }
  return out;
}
