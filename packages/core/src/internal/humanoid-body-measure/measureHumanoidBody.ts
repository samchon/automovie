import type {
  AutoMovieHumanoidBone,
  IAutoMovieBodyMeasure,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareConvexHull2D } from "../convex-hull/hullQueries";
import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { measureHumanoidNeutralBounds } from "../kinematics/rest-geometry/measureHumanoidNeutralBounds";
import { preparePhysicalShapeBounds } from "../physical-bounds/preparePhysicalShapeBounds";
import { physicalShapeCore } from "../physical-shape-reads/physicalShapeCore";
import {
  multiply,
  prepareAxisAngle,
  rotateVector,
} from "../rotation/quaternion";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
import {
  add,
  create,
  cross,
  dot,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";
import { UP } from "../vectors/vector3/UP";
import type { IHumanoidNeutralBounds } from "./IHumanoidNeutralBounds";
import type { IMeasureHumanoidBodyRunChest } from "./IMeasureHumanoidBodyRunChest";
import type { IMeasureHumanoidBodyRunHead } from "./IMeasureHumanoidBodyRunHead";
import type { IMeasureHumanoidBodyRunRear } from "./IMeasureHumanoidBodyRunRear";
import type { IMeasureHumanoidBodyRunToes } from "./IMeasureHumanoidBodyRunToes";

export function measureHumanoidBody(
  skeleton: IAutoMovieSkeleton,
  profile: IAutoMoviePhysicalProfile,
  neutral?: readonly IHumanoidNeutralBounds[],
  callHulls?: Map<IAutoMoviePhysicalShapeHull, IAutoMoviePhysicalHullFaces.IHull>,
): IAutoMovieBodyMeasure {
  const turnUp: (angle: number) => IAutoMovieQuaternion =
    prepareAxisAngle(UP);
  const rest: (IAutoMovieVector3 | undefined)[] = [];
  for (const bone of skeleton.bones)
    rest[BONE_INDEX[bone.bone]] = add(
      bone.parent === null
        ? create(0, 0, 0)
        : rest[BONE_INDEX[bone.parent]]!,
      bone.rest.translation,
    );
  function at(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    const p: IAutoMovieVector3 | undefined =
      rest[BONE_INDEX[bone]];
    if (p === undefined) throw new Error(`The humanoid lacks ${bone}`);
    return p;
  }
  function sides(read: (side: "left" | "right") => number): number {
    return (read("left") + read("right")) / 2;
  }
  const bone = (side: string, name: string): AutoMovieHumanoidBone =>
    `${side}${name}` as AutoMovieHumanoidBone;
  function distance(
    a: AutoMovieHumanoidBone,
    b: AutoMovieHumanoidBone,
  ): number {
    return length(subtract(at(a), at(b)));
  }
  // Each bone's first segment and that segment's bounds, by the bone's index.
  const segments: (IAutoMoviePhysicalSegment | undefined)[] = [];
  const extents: (IAutoMoviePhysicalShapeBounds.IResult | undefined)[] = [];
  let top: number = -Infinity;
  for (const [place, part] of profile.segments.entries()) {
    const extent: IAutoMoviePhysicalShapeBounds.IResult =
      neutral === undefined
        ? measureHumanoidNeutralBounds(part)
        : neutral[place]!;
    top = Math.max(top, extent.max.y);
    const index: number =
      BONE_INDEX[part.bone as AutoMovieHumanoidBone];
    if (segments[index] !== undefined) continue;
    segments[index] = part;
    extents[index] = extent;
  }
  function find(
    name: AutoMovieHumanoidBone,
  ): IAutoMoviePhysicalSegment | undefined {
    return segments[BONE_INDEX[name]];
  }
  function segment(name: AutoMovieHumanoidBone): IAutoMoviePhysicalSegment {
    const s: IAutoMoviePhysicalSegment | undefined = find(name);
    if (s === undefined) throw new Error(`The humanoid profile lacks ${name}`);
    return s;
  }
  function bounds(
    name: AutoMovieHumanoidBone,
  ): IAutoMoviePhysicalShapeBounds.IResult {
    const extent: IAutoMoviePhysicalShapeBounds.IResult | undefined =
      extents[BONE_INDEX[name]];
    if (extent === undefined)
      throw new Error(`The humanoid profile lacks ${name}`);
    return extent;
  }
  function radius(name: AutoMovieHumanoidBone): number {
    return Math.max(
      ...segment(name).shapes.map(
        (shape: IAutoMoviePhysicalShape): number => {
          if (shape.kind === "box")
            return Math.min(
              shape.halfExtents.x,
              shape.halfExtents.y,
              shape.halfExtents.z,
            );
          if (shape.kind === "sphere" || shape.kind === "capsule")
            return shape.radius;
          if (shape.kind === "hull") {
            // Half the hull's least width: the narrowest slab between a face
            // plane and the vertex farthest behind it.
            let hull: IAutoMoviePhysicalHullFaces.IHull | undefined =
              shape.hull ?? callHulls?.get(shape);
            if (hull === undefined) {
              hull = buildPhysicalHullFaces(shape.points, false);
              callHulls?.set(shape, hull);
            }
            const faces: readonly IAutoMoviePhysicalHullFaces.IFace[] =
              hull.faces;
            const vertices: readonly IAutoMovieVector3[] = hull.vertices;
            const vCount: number = vertices.length;
            let width: number = Infinity;
            for (let fi: number = 0; fi < faces.length; ++fi) {
              const face: IAutoMoviePhysicalHullFaces.IFace = faces[fi]!;
              const n: IAutoMovieVector3 = face.normal;
              const nx: number = n.x;
              const ny: number = n.y;
              const nz: number = n.z;
              let back: number = Infinity;
              for (let vi: number = 0; vi < vCount; ++vi) {
                const v: IAutoMovieVector3 = vertices[vi]!;
                const d: number = nx * v.x + ny * v.y + nz * v.z;
                if (d < back) back = d;
              }
              const slab: number = face.offset - back;
              if (slab < width) width = slab;
            }
            return width / 2;
          }
          shape satisfies never;
          throw new Error("Unknown physical shape kind");
        },
      ),
    );
  }
  const head: IMeasureHumanoidBodyRunHead = bounds("head");
  const chest: IMeasureHumanoidBodyRunChest = bounds("chest");
  function hand(side: "left" | "right"): number {
    const wrist: IAutoMovieVector3 = at(bone(side, "Hand"));
    const axis: IAutoMovieVector3 = normalize(
      subtract(wrist, at(bone(side, "LowerArm"))),
    );
    // The hand's colliders and, when the profile has them, its fingers'.
    const parts: AutoMovieHumanoidBone[] = [
      bone(side, "Hand"),
      ...profile.segments
        .map(
          (x: IAutoMoviePhysicalSegment): AutoMovieHumanoidBone =>
            x.bone as AutoMovieHumanoidBone,
        )
        .filter(
          (x: AutoMovieHumanoidBone): boolean =>
            x.startsWith(side) && /(Thumb|Index|Middle|Ring|Little)/.test(x),
        ),
    ];
    let far: number = 0;
    for (const part of parts) {
      const b: { min: IAutoMovieVector3; max: IAutoMovieVector3 } =
        bounds(part);
      for (const x of [b.min.x, b.max.x])
        for (const y of [b.min.y, b.max.y])
          for (const z of [b.min.z, b.max.z])
            far = Math.max(
              far,
              dot(
                subtract({ x, y, z }, wrist),
                axis,
              ),
            );
    }
    return far;
  }
  // Length, heel and breadth read the same foot/toe union.
  function foot(
    side: "left" | "right",
  ): IAutoMoviePhysicalShapeBounds.IResult {
    const rear: IMeasureHumanoidBodyRunRear = bounds(bone(side, "Foot"));
    if (find(bone(side, "Toes")) === undefined) return rear;
    const toes: IMeasureHumanoidBodyRunToes = bounds(bone(side, "Toes"));
    return {
      min: {
        x: Math.min(rear.min.x, toes.min.x),
        y: Math.min(rear.min.y, toes.min.y),
        z: Math.min(rear.min.z, toes.min.z),
      },
      max: {
        x: Math.max(rear.max.x, toes.max.x),
        y: Math.max(rear.max.y, toes.max.y),
        z: Math.max(rear.max.z, toes.max.z),
      },
    };
  }
  // A foot is narrowest square to its own long axis, across the metatarsal
  // heads, whatever toe-out its rest gives it; the body's lateral axis would
  // add the turned foot's length to its breadth. The narrowest horizontal
  // strip of a convex set lies flush with an edge of its plan hull, so each
  // edge normal of the colliders' plan points is a candidate, and each
  // candidate's breadth is read from the colliders' exact turned bounds.
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    prepareConvexHull2D();
  function breadth(side: "left" | "right"): number {
    const parts: IAutoMoviePhysicalSegment[] = [
      segment(bone(side, "Foot")),
      ...(find(bone(side, "Toes")) === undefined
        ? []
        : [segment(bone(side, "Toes"))]),
    ];
    const points: IAutoMovieVector3[] = parts.flatMap(
      (part: IAutoMoviePhysicalSegment): IAutoMovieVector3[] =>
        part.shapes.flatMap(
          (shape: IAutoMoviePhysicalShape): IAutoMovieVector3[] =>
            physicalShapeCore(shape).map(
              (local: IAutoMovieVector3): IAutoMovieVector3 =>
                add(
                  part.neutral.position,
                  rotateVector(
                    part.neutral.rotation,
                    add(
                      shape.transform.position,
                      rotateVector(shape.transform.rotation, local),
                    ),
                  ),
                ),
            ),
        ),
    );
    const hull: IAutoMovieVector3[] = hullOf(points);
    const allHulls: boolean = parts.every(
      (part: IAutoMoviePhysicalSegment): boolean =>
        part.shapes.every(
          (shape: IAutoMoviePhysicalShape): boolean => shape.kind === "hull",
        ),
    );
    let least: number = foot(side).max.x - foot(side).min.x;
    if (allHulls) {
      // For pure convex-hull feet, rotating by `turnUp(atan2(-along, across))`
      // maps the horizontal unit edge normal `(across, -along) / len` onto +X,
      // so the turned X-extrema of all foot points equal the linear projection
      // extrema over the already-computed 2D convex hull `hull`.
      const hLen: number = hull.length;
      for (let index: number = 0; index < hLen; ++index) {
        const point: IAutoMovieVector3 = hull[index]!;
        const next: IAutoMovieVector3 = hull[index + 1 < hLen ? index + 1 : 0]!;
        const along: number = next.x - point.x;
        const across: number = next.z - point.z;
        if (along === 0 && across === 0) continue;
        const len: number = Math.hypot(along, across);
        const ux: number = across / len;
        const uz: number = -along / len;
        let min: number = Infinity;
        let max: number = -Infinity;
        for (let hi: number = 0; hi < hLen; ++hi) {
          const hp: IAutoMovieVector3 = hull[hi]!;
          const proj: number = ux * hp.x + uz * hp.z;
          if (proj < min) min = proj;
          if (proj > max) max = proj;
        }
        const span: number = max - min;
        if (span < least) least = span;
      }
      return least;
    }
    // Each collider's exact bounds, prepared once; the turn is each edge's.
    const colliders: readonly {
      part: IAutoMoviePhysicalSegment;
      bounds: (
        pose: IAutoMovieRigidTransform,
      ) => IAutoMoviePhysicalShapeBounds.IResult;
    }[] = parts.flatMap((part: IAutoMoviePhysicalSegment) =>
      part.shapes.map((shape: IAutoMoviePhysicalShape) => ({
        part,
        bounds:
          preparePhysicalShapeBounds(shape),
      })),
    );
    hull.forEach((point: IAutoMovieVector3, index: number): void => {
      const next: IAutoMovieVector3 = hull[(index + 1) % hull.length]!;
      const along: number = next.x - point.x;
      const across: number = next.z - point.z;
      if (along === 0 && across === 0) return;
      // Turn the edge's normal onto +X about +Y.
      const turn: IAutoMovieQuaternion = turnUp(
        (Math.atan2(-along, across) * 180) / Math.PI,
      );
      let min: number = Infinity;
      let max: number = -Infinity;
      for (const { part, bounds: boundsOf } of colliders) {
        const turned: IAutoMoviePhysicalShapeBounds.IResult = boundsOf({
          position: rotateVector(
            turn,
            part.neutral.position,
          ),
          rotation: multiply(
            turn,
            part.neutral.rotation,
          ),
        });
        min = Math.min(min, turned.min.x);
        max = Math.max(max, turned.max.x);
      }
      least = Math.min(least, max - min);
    });
    return least;
  }
  // The hand's breadth from its own colliders across the knuckle line (the
  // index knuckle's offset from the little finger's, square to the wrist-to-
  // middle-knuckle axis), the colliders turned so that line is +X. A rig with
  // a human identity replaces it with the identity's skin measure
  // (`AutoMovieMotionHumanBody.create`).
  function knuckleBreadth(side: "left" | "right"): number {
    const long: IAutoMovieVector3 = normalize(
      subtract(at(bone(side, "MiddleProximal")), at(bone(side, "Hand"))),
    );
    const offset: IAutoMovieVector3 = subtract(
      at(bone(side, "IndexProximal")),
      at(bone(side, "LittleProximal")),
    );
    const across: IAutoMovieVector3 = normalize(
      subtract(offset, scale(long, dot(offset, long))),
    );
    const axis: IAutoMovieVector3 = cross(across, {
      x: 1,
      y: 0,
      z: 0,
    });
    const sine: number = length(axis);
    const turn: IAutoMovieQuaternion =
      sine < 1e-12
        ? across.x > 0
          ? { x: 0, y: 0, z: 0, w: 1 }
          : turnUp(180)
        : prepareAxisAngle(axis)((Math.atan2(sine, across.x) * 180) / Math.PI);
    const part: IAutoMoviePhysicalSegment = segment(bone(side, "Hand"));
    let min: number = Infinity;
    let max: number = -Infinity;
    for (const shape of part.shapes) {
      const turned: IAutoMoviePhysicalShapeBounds.IResult =
        preparePhysicalShapeBounds(shape)({
          position: rotateVector(turn, part.neutral.position),
          rotation: multiply(turn, part.neutral.rotation),
        });
      min = Math.min(min, turned.min.x);
      max = Math.max(max, turned.max.x);
    }
    return max - min;
  }
  const eyes: boolean =
    rest[BONE_INDEX.leftEye] !== undefined &&
    rest[BONE_INDEX.rightEye] !== undefined;
  return {
    stature: top,
    mass: profile.mass,
    hipHeight: sides(
      (s: "left" | "right"): number => at(bone(s, "UpperLeg")).y,
    ),
    hipHalfWidth: distance("leftUpperLeg", "rightUpperLeg") / 2,
    waistHeight: at("spine").y,
    chestHeight: at("chest").y,
    neckHeight: at("neck").y,
    headHeight: at("head").y,
    eyeHeight: eyes ? (at("leftEye").y + at("rightEye").y) / 2 : at("head").y,
    headRadius:
      Math.min(
        head.max.x - head.min.x,
        head.max.y - head.min.y,
        head.max.z - head.min.z,
      ) / 2,
    shoulderHeight: sides(
      (s: "left" | "right"): number => at(bone(s, "UpperArm")).y,
    ),
    shoulderHalfWidth: distance("leftUpperArm", "rightUpperArm") / 2,
    upperArm: sides((s: "left" | "right"): number =>
      distance(bone(s, "UpperArm"), bone(s, "LowerArm")),
    ),
    forearm: sides((s: "left" | "right"): number =>
      distance(bone(s, "LowerArm"), bone(s, "Hand")),
    ),
    hand: sides(hand),
    thigh: sides((s: "left" | "right"): number =>
      distance(bone(s, "UpperLeg"), bone(s, "LowerLeg")),
    ),
    shank: sides((s: "left" | "right"): number =>
      distance(bone(s, "LowerLeg"), bone(s, "Foot")),
    ),
    ankleHeight: sides(
      (s: "left" | "right"): number => at(bone(s, "Foot")).y,
    ),
    footLength: sides(
      (s: "left" | "right"): number => foot(s).max.z - foot(s).min.z,
    ),
    heel: sides(
      (s: "left" | "right"): number => at(bone(s, "Foot")).z - foot(s).min.z,
    ),
    footBreadth: sides(breadth),
    handBreadth: sides(knuckleBreadth),
    chestDepth: chest.max.z - chest.min.z,
    chestBreadth: chest.max.x - chest.min.x,
    upperArmRadius: sides((s: "left" | "right"): number =>
      radius(bone(s, "UpperArm")),
    ),
    forearmRadius: sides((s: "left" | "right"): number =>
      radius(bone(s, "LowerArm")),
    ),
    thighRadius: sides((s: "left" | "right"): number =>
      radius(bone(s, "UpperLeg")),
    ),
    shankRadius: sides((s: "left" | "right"): number =>
      radius(bone(s, "LowerLeg")),
    ),
  };
}
