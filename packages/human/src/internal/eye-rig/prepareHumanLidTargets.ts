import { AutoMovieEngineSkinning } from "@automovie/engine";
import type {
  AutoMovieClinicalAxis,
  AutoMovieSkinJoint,
  IAutoMovieDrivenCurve,
  IAutoMovieExpressionJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieJointPose,
  IAutoMovieMeshMorphTarget,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanRigidMotion } from "../face-units/IHumanRigidMotion";
import { HUMAN_EYE_TURN } from "./HUMAN_EYE_TURN";
import type { IHumanLidRig } from "./IHumanLidRig";
import { blendHumanSkinMotions } from "./blendHumanSkinMotions";

/**
 * The lids' and the gaze's skin targets: what the lid helpers' turn about the
 * globe leaves of the lids' motion, and what the lid channels and the gaze
 * move on the face beyond the lids.
 *
 * A lid vertex turned about the globe centre keeps its distance from it, but
 * the globe is no sphere: the cornea bulges past the sclera and the sulcus at
 * the limbus dips below it, so a lid turned over the cornea would enter it
 * and one turned off it would lift. The lids rest on the globe at a
 * clearance, and they keep it as they move: a vertex within the lid's
 * thickness of the globe moves along its ray from the centre to the globe's
 * surface there plus its own rest clearance, fully within `INNER` globe radii
 * and fading to its turned place at `OUTER`, where the brow and the cheek
 * stand off the globe. The gaze turns the globe under the lids, so the
 * surface is read in the turned eye's frame.
 *
 * Pose space deformation keys that move (Lewis, Cordner and Fong 2000):
 * for each lid, closing and opening, at fractions of the contact (`LID_KEYS`),
 * the lid placed by its channel's row scaled to the key, and for each eye's
 * flexion and twist, each sign, at half and full turn (`EYE_KEYS`), the lids
 * placed by their follow and the lid keys' targets deducted. Each stores the
 * shift by the inverse of the skinning's linear part at its key, and a
 * piecewise-linear driver of the helper's or the eye's angle raises it from
 * zero at the neighbouring keys to one at its own, the last key holding.
 *
 * MakeHuman's lid and gaze targets carried from HM08 move the lid band as
 * translations that cut through the globe, by up to 4.2 mm at the blink on
 * the specimen, and cross the margins, which the closed lid showed bunched.
 * The lids' motion is the helpers' and these keys' instead, and the carried
 * targets keep only the face beyond the lids: a vertex keeps its carried
 * shift by the share `1 - lids` it takes outside the lid band times
 * `1 - conform` outside the lid's thickness of the globe. A lid channel's
 * target keeps the channel's name; a gaze target's face goes into the eye's
 * keys, scaled by the key's share of the full turn, the model turning the eye
 * by gaze rather than the target.
 *
 * @param input The lids' rig, the rest skin and its weights, the skin's
 *   blend, the head's and eyes' rest, the skeleton's pose resolver and
 *   helpers' follow, the carried targets and the target storer.
 * @returns The lid channels' face targets and the lid and gaze correctives.
 */
export function prepareHumanLidTargets(input: {
  rig: IHumanLidRig;
  positions: ArrayLike<number>;
  palette: readonly AutoMovieSkinJoint[];
  boneIndices: readonly number[];
  weights: readonly number[];
  method: "linear" | "dual-quaternion";
  head: IAutoMovieResolvedBone;
  eyes: readonly IAutoMovieResolvedBone[];
  resolve: (pose: IAutoMoviePose) => readonly IAutoMovieResolvedBone[];
  follow: (pose: IAutoMoviePose) => IAutoMoviePose;
  skeleton: string;
  carried: readonly IAutoMovieMeshMorphTarget[];
  shape: (
    shift: Float64Array,
    moved: readonly number[],
    pose?: {
      at: (v: number, out: number[]) => void;
      back: (v: number, normal: readonly number[], out: number[]) => void;
    },
  ) => { indices: number[]; positions: number[]; normals: number[] };
}): IAutoMovieMeshMorphTarget[] {
  const { rig, positions } = input;
  const vertexCount: number = positions.length / 3;
  const helpers: readonly IAutoMovieHelperBone[] = rig.helpers;
  const locals = AutoMovieEngineSkinning.prepareHelperLocals(helpers);
  const restLocals = locals({}).map((l) => ({
    translation: { ...l.translation },
    rotation: l.rotation,
  }));
  const slotOf: Map<AutoMovieSkinJoint, number> = new Map(
    input.palette.map((j: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [j, i]),
  );
  const targets: IAutoMovieMeshMorphTarget[] = [];
  const shift: Float64Array = new Float64Array(3 * vertexCount);
  const carried = (name: string): Float64Array | null => {
    const target: IAutoMovieMeshMorphTarget | undefined = input.carried.find(
      (t: IAutoMovieMeshMorphTarget): boolean => t.name === name,
    );
    if (target === undefined) return null;
    const field: Float64Array = new Float64Array(3 * vertexCount);
    const indices: readonly number[] =
      target.indices ?? Array.from({ length: vertexCount }, (_, v: number): number => v);
    indices.forEach((v: number, r: number): void => {
      field[3 * v] = target.positions[3 * r]!;
      field[3 * v + 1] = target.positions[3 * r + 1]!;
      field[3 * v + 2] = target.positions[3 * r + 2]!;
    });
    return field;
  };

  for (const side of rig.sides) {
    const [cx, cy, cz] = side.centre;
    const equator: number = side.radius(0, 1, 0);
    const eyeRest: IAutoMovieResolvedBone = input.eyes.find(
      (b: IAutoMovieResolvedBone): boolean => b.bone === side.eye,
    )!;
    const upperSlot: number = slotOf.get(side.upper)!;
    const lowerSlot: number = slotOf.get(side.lower)!;
    const suffix: string = side.eye === "leftEye" ? "Left" : "Right";

    // Every vertex on this eye's side of the face, its rest clearance off the
    // globe, its conforming share and its share of the face beyond the lids.
    const vertices: number[] = [];
    for (let v: number = 0; v < vertexCount; ++v)
      if (Math.sign(positions[3 * v + 2]!) === Math.sign(cz)) vertices.push(v);
    const gap: Float64Array = new Float64Array(vertexCount);
    const conform: Float64Array = new Float64Array(vertexCount);
    const face: Float64Array = new Float64Array(vertexCount);
    for (const v of vertices) {
      const dx: number = positions[3 * v]! - cx;
      const dy: number = positions[3 * v + 1]! - cy;
      const dz: number = positions[3 * v + 2]! - cz;
      const g: number = Math.hypot(dx, dy, dz) - side.radius(dx, dy, dz);
      gap[v] = g;
      conform[v] = 1 - smoothstep(INNER * equator, OUTER * equator, g);
      face[v] =
        (1 - smoothstep(0, SHARE_FADE, rig.upper[v]! + rig.lower[v]!)) *
        (1 - conform[v]!);
    }
    const near: number[] = vertices.filter((v: number): boolean => conform[v]! > 0);

    // A vertex's blend under the helpers' motions.
    const blendAt = (
      v: number,
      upper: IHumanRigidMotion,
      lower: IHumanRigidMotion,
    ): ReturnType<typeof blendHumanSkinMotions> => {
      let wu: number = 0;
      let wl: number = 0;
      for (let s: number = 0; s < 4; ++s) {
        const b: number = input.boneIndices[4 * v + s]!;
        if (b === upperSlot) wu += input.weights[4 * v + s]!;
        else if (b === lowerSlot) wl += input.weights[4 * v + s]!;
      }
      return blendHumanSkinMotions([upper, lower], [wu, wl], input.method);
    };
    // The helpers' world motions under a pose's helpers.
    const motions = (
      pose: readonly IAutoMovieHelperPose[],
    ): [IHumanRigidMotion, IHumanRigidMotion] => {
      const posed = locals({ helpers: [...pose] });
      return [side.upper, side.lower].map((bone): IHumanRigidMotion => {
        const i: number = helpers.findIndex((h: IAutoMovieHelperBone): boolean => h.bone === bone);
        return motionOf(input.head, restLocals[i]!, posed[i]!);
      }) as [IHumanRigidMotion, IHumanRigidMotion];
    };

    // The shift at a key: each near vertex moved onto the globe's surface
    // plus its rest clearance in the eye's frame, and the face's carried
    // shift by its share, less what `deduct` already moves, by the inverse of
    // the skinning's linear part.
    const keyed = (
      pose: readonly IAutoMovieHelperPose[],
      eye: IAutoMovieQuaternion,
      faceShift: Float64Array | null,
      faceScale: number,
      deduct: ((v: number, out: number[]) => void) | null,
    ): { moved: number[]; at: (v: number, out: number[]) => void; back: (v: number, n: readonly number[], out: number[]) => void } => {
      const [upper, lower] = motions(pose);
      const inverse: IAutoMovieQuaternion = { x: -eye.x, y: -eye.y, z: -eye.z, w: eye.w };
      const rest: number[] = [0, 0, 0];
      const posed: number[] = [0, 0, 0];
      const local: number[] = [0, 0, 0];
      const minus: number[] = [0, 0, 0];
      const back: number[] = [0, 0, 0];
      const moved: number[] = [];
      const candidates: Set<number> = new Set(near);
      if (faceShift !== null)
        for (const v of vertices)
          if (
            face[v]! > 0 &&
            (faceShift[3 * v] !== 0 || faceShift[3 * v + 1] !== 0 || faceShift[3 * v + 2] !== 0)
          )
            candidates.add(v);
      for (const v of candidates) {
        const blend = blendAt(v, upper, lower);
        for (let a: number = 0; a < 3; ++a) rest[a] = positions[3 * v + a]!;
        blend.apply(rest, posed);
        const target: number[] = [posed[0]!, posed[1]!, posed[2]!];
        const c: number = conform[v]!;
        if (c > 0) {
          rotate(inverse, [posed[0]! - cx, posed[1]! - cy, posed[2]! - cz], local);
          const r: number = Math.hypot(local[0]!, local[1]!, local[2]!);
          const surface: number = side.radius(local[0]!, local[1]!, local[2]!) + gap[v]!;
          const scale: number = (r + c * (surface - r)) / r;
          rotate(eye, [local[0]! * scale, local[1]! * scale, local[2]! * scale], local);
          target[0] = cx + local[0]!;
          target[1] = cy + local[1]!;
          target[2] = cz + local[2]!;
        }
        if (faceShift !== null && face[v]! > 0)
          for (let a: number = 0; a < 3; ++a)
            target[a]! += faceScale * face[v]! * faceShift[3 * v + a]!;
        blend.solve(
          [target[0]! - posed[0]!, target[1]! - posed[1]!, target[2]! - posed[2]!],
          back,
        );
        if (deduct !== null) {
          deduct(v, minus);
          for (let a: number = 0; a < 3; ++a) back[a]! -= minus[a]!;
        }
        if (Math.hypot(back[0]!, back[1]!, back[2]!) <= SIGNIFICANT_SHIFT) continue;
        shift[3 * v] = back[0]!;
        shift[3 * v + 1] = back[1]!;
        shift[3 * v + 2] = back[2]!;
        moved.push(v);
      }
      moved.sort((a: number, b: number): number => a - b);
      return {
        moved,
        at: (v: number, out: number[]): void => {
          const blend = blendAt(v, upper, lower);
          for (let a: number = 0; a < 3; ++a) rest[a] = positions[3 * v + a]! + shift[3 * v + a]!;
          blend.apply(rest, out);
        },
        back: (v: number, normal: readonly number[], out: number[]): void =>
          blendAt(v, upper, lower).solve(normal, out),
      };
    };
    const store = (
      name: string,
      key: ReturnType<typeof keyed>,
      driver: IAutoMovieMeshMorphTarget["driver"] | null,
    ): IAutoMovieMeshMorphTarget | null => {
      if (key.moved.length === 0) return null;
      const stored = input.shape(shift, key.moved, { at: key.at, back: key.back });
      const target: IAutoMovieMeshMorphTarget = {
        name,
        ...stored,
        ...(driver === null ? {} : { driver }),
      };
      for (const v of key.moved) shift.fill(0, 3 * v, 3 * v + 3);
      targets.push(target);
      return target;
    };

    // The lid channels keep the face beyond the lids, at rest.
    for (const channel of ["eyeBlink", "eyeWide", "eyeSquint"]) {
      const field: Float64Array | null = carried(`${channel}${suffix}`);
      if (field === null) continue;
      const moved: number[] = [];
      for (const v of vertices) {
        if (!(face[v]! > 0)) continue;
        const sx: number = face[v]! * field[3 * v]!;
        const sy: number = face[v]! * field[3 * v + 1]!;
        const sz: number = face[v]! * field[3 * v + 2]!;
        if (Math.hypot(sx, sy, sz) <= SIGNIFICANT_SHIFT) continue;
        shift[3 * v] = sx;
        shift[3 * v + 1] = sy;
        shift[3 * v + 2] = sz;
        moved.push(v);
      }
      if (moved.length !== 0)
        targets.push({ name: `${channel}${suffix}`, ...input.shape(shift, moved) });
      for (const v of moved) shift.fill(0, 3 * v, 3 * v + 3);
    }

    // The lid keys, each lid placed alone by the row that moves it that way.
    const lidTargets: { bone: string; curve: IAutoMovieDrivenCurve; target: IAutoMovieMeshMorphTarget }[] = [];
    const rows: readonly IAutoMovieExpressionJoint[] = rig.expressionJoints;
    const row = (channel: string, joint: string): IAutoMovieExpressionJoint =>
      rows.find(
        (r: IAutoMovieExpressionJoint): boolean => r.channel === `${channel}${suffix}` && r.joint === joint,
      )!;
    const lowerHelper: IAutoMovieHelperBone = helpers.find((h) => h.bone === side.lower)!;
    const opening = lowerHelper.follow!.terms.filter((t) => t.from === "flexion");
    const lowerOpen: IAutoMovieExpressionJoint = {
      channel: `eyeLookDown${suffix}` as IAutoMovieExpressionJoint["channel"],
      joint: side.lower,
      flexion: opening.find((t) => t.to === "flexion")?.positive ?? 1,
      abduction: opening.find((t) => t.to === "abduction")?.positive ?? 0,
      twist: opening.find((t) => t.to === "twist")?.positive ?? 0,
    };
    const ways: { bone: typeof side.upper; motion: IAutoMovieExpressionJoint; sign: 1 | -1; keys: readonly number[] }[] = [
      { bone: side.upper, motion: row("eyeBlink", side.upper), sign: 1, keys: LID_KEYS.upperClose },
      { bone: side.upper, motion: row("eyeWide", side.upper), sign: -1, keys: LID_KEYS.open },
      { bone: side.lower, motion: row("eyeSquint", side.lower), sign: -1, keys: LID_KEYS.lowerClose },
      { bone: side.lower, motion: lowerOpen, sign: 1, keys: LID_KEYS.open },
    ];
    for (const way of ways) {
      const angles: number[] = way.keys.map((k: number): number => way.sign * k * side.contact);
      angles.forEach((angle: number, n: number): void => {
        const scale: number = angle / way.motion.flexion;
        const slide: IAutoMovieVector3 | null | undefined = way.motion.translation;
        const pose: IAutoMovieHelperPose = {
          bone: way.bone,
          flexion: angle,
          abduction: scale * way.motion.abduction,
          twist: scale * way.motion.twist,
          ...(slide === undefined || slide === null
            ? {}
            : { translation: { x: scale * slide.x, y: scale * slide.y, z: scale * slide.z } }),
        };
        const curve: IAutoMovieDrivenCurve = hat(angles, n);
        const target: IAutoMovieMeshMorphTarget | null = store(
          `${way.bone}_${way.sign > 0 ? "plus" : "minus"}_${n + 1}`,
          keyed([pose], IDENTITY, null, 0, null),
          { bone: way.bone, axis: "flexion", curve },
        );
        if (target !== null) lidTargets.push({ bone: way.bone, curve, target });
      });
    }
    // The eye keys: the lids follow, the lid keys' targets are deducted and
    // the gaze target's face is added by the key's share of the full turn.
    const looks: { axis: AutoMovieClinicalAxis; sign: 1 | -1; full: number; target: string }[] =
      side.eye === "leftEye"
        ? [
            { axis: "flexion", sign: 1, full: HUMAN_EYE_TURN.down, target: "eyeLookDownLeft" },
            { axis: "flexion", sign: -1, full: HUMAN_EYE_TURN.up, target: "eyeLookUpLeft" },
            { axis: "twist", sign: 1, full: HUMAN_EYE_TURN.outer, target: "eyeLookOutLeft" },
            { axis: "twist", sign: -1, full: HUMAN_EYE_TURN.inner, target: "eyeLookInLeft" },
          ]
        : [
            { axis: "flexion", sign: 1, full: HUMAN_EYE_TURN.down, target: "eyeLookDownRight" },
            { axis: "flexion", sign: -1, full: HUMAN_EYE_TURN.up, target: "eyeLookUpRight" },
            { axis: "twist", sign: 1, full: HUMAN_EYE_TURN.inner, target: "eyeLookInRight" },
            { axis: "twist", sign: -1, full: HUMAN_EYE_TURN.outer, target: "eyeLookOutRight" },
          ];
    for (const look of looks) {
      const field: Float64Array | null = carried(look.target);
      const angles: number[] = EYE_KEYS.map((k: number): number => look.sign * k * look.full);
      angles.forEach((angle: number, n: number): void => {
        const joint: IAutoMovieJointPose = {
          bone: side.eye,
          flexion: look.axis === "flexion" ? angle : 0,
          abduction: null,
          twist: look.axis === "twist" ? angle : 0,
        };
        const placed: IAutoMoviePose = input.follow({
          skeleton: input.skeleton,
          root: null,
          joints: [joint],
        });
        const eyePosed: IAutoMovieResolvedBone = input
          .resolve(placed)
          .find((b: IAutoMovieResolvedBone): boolean => b.bone === side.eye)!;
        const eye: IAutoMovieQuaternion = multiply(
          eyePosed.worldRotation,
          conjugate(eyeRest.worldRotation),
        );
        const lidPose: readonly IAutoMovieHelperPose[] = (placed.helpers ?? []).filter(
          (h: IAutoMovieHelperPose): boolean => h.bone === side.upper || h.bone === side.lower,
        );
        store(
          `${side.eye}_${look.axis}_${look.sign > 0 ? "plus" : "minus"}_${n + 1}`,
          keyed(lidPose, eye, field, Math.abs(angle) / look.full, deductOf(lidTargets, lidPose)),
          { bone: side.eye, axis: look.axis, curve: hat(angles, n) },
        );
      });
    }
  }
  return targets;
}

/**
 * The shifts the lid keys raise under a pose of the lids, by vertex: each
 * key's stored shift by its driver's weight at the lid's angle.
 */
function deductOf(
  lids: readonly { bone: string; curve: IAutoMovieDrivenCurve; target: IAutoMovieMeshMorphTarget }[],
  pose: readonly IAutoMovieHelperPose[],
): (v: number, out: number[]) => void {
  const raised: { weight: number; rows: Map<number, number>; positions: readonly number[] }[] = [];
  for (const entry of lids) {
    const angle: number = pose.find((p: IAutoMovieHelperPose): boolean => p.bone === entry.bone)?.flexion ?? 0;
    const weight: number = evaluate(entry.curve, angle);
    if (weight === 0) continue;
    const rows: Map<number, number> = new Map();
    (entry.target.indices ?? []).forEach((v: number, r: number): void => {
      rows.set(v, r);
    });
    raised.push({ weight, rows, positions: entry.target.positions });
  }
  return (v: number, out: number[]): void => {
    out[0] = 0;
    out[1] = 0;
    out[2] = 0;
    for (const { weight, rows, positions } of raised) {
      const r: number | undefined = rows.get(v);
      if (r === undefined) continue;
      out[0]! += weight * positions[3 * r]!;
      out[1]! += weight * positions[3 * r + 1]!;
      out[2]! += weight * positions[3 * r + 2]!;
    }
  };
}

/** A key's driver: zero at its neighbours, one at it, the last key holding. */
function hat(angles: readonly number[], n: number): IAutoMovieDrivenCurve {
  const before: number = n === 0 ? 0 : angles[n - 1]!;
  const points: { source: number; output: number }[] = [
    { source: before, output: 0 },
    { source: angles[n]!, output: 1 },
    ...(n + 1 < angles.length ? [{ source: angles[n + 1]!, output: 0 }] : []),
  ];
  return { points: points.sort((a, b): number => a.source - b.source) };
}

/** A piecewise-linear curve at `x`, holding its end outputs outside. */
function evaluate(curve: IAutoMovieDrivenCurve, x: number): number {
  const points = curve.points;
  if (x <= points[0]!.source) return points[0]!.output;
  for (let i: number = 1; i < points.length; ++i)
    if (x <= points[i]!.source) {
      const a = points[i - 1]!;
      const b = points[i]!;
      return a.output + ((x - a.source) / (b.source - a.source)) * (b.output - a.output);
    }
  return points[points.length - 1]!.output;
}

/** A helper's world motion from its rest local frame to a posed one under a still head. */
function motionOf(
  head: IAutoMovieResolvedBone,
  rest: { translation: IAutoMovieVector3; rotation: IAutoMovieQuaternion },
  posed: { translation: IAutoMovieVector3; rotation: IAutoMovieQuaternion },
): IHumanRigidMotion {
  const place = (local: { translation: IAutoMovieVector3; rotation: IAutoMovieQuaternion }) => {
    const offset: number[] = [0, 0, 0];
    rotate(head.worldRotation, [local.translation.x, local.translation.y, local.translation.z], offset);
    return {
      rotation: multiply(head.worldRotation, local.rotation),
      position: [
        head.worldPosition.x + offset[0]!,
        head.worldPosition.y + offset[1]!,
        head.worldPosition.z + offset[2]!,
      ],
    };
  };
  const from = place(rest);
  const to = place(posed);
  const turn: IAutoMovieQuaternion = multiply(to.rotation, conjugate(from.rotation));
  const turned: number[] = [0, 0, 0];
  rotate(turn, from.position, turned);
  return {
    rotation: [turn.x, turn.y, turn.z, turn.w],
    translation: [
      to.position[0]! - turned[0]!,
      to.position[1]! - turned[1]!,
      to.position[2]! - turned[2]!,
    ],
  };
}

/** Turn a vector by a unit quaternion into `out`. */
function rotate(q: IAutoMovieQuaternion, p: readonly number[], out: number[]): void {
  const tx: number = 2 * (q.y * p[2]! - q.z * p[1]!);
  const ty: number = 2 * (q.z * p[0]! - q.x * p[2]!);
  const tz: number = 2 * (q.x * p[1]! - q.y * p[0]!);
  out[0] = p[0]! + q.w * tx + (q.y * tz - q.z * ty);
  out[1] = p[1]! + q.w * ty + (q.z * tx - q.x * tz);
  out[2] = p[2]! + q.w * tz + (q.x * ty - q.y * tx);
}

function multiply(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

function conjugate(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: -q.x, y: -q.y, z: -q.z, w: q.w };
}

/** Hermite smoothstep from `a` to `b`. */
function smoothstep(a: number, b: number, x: number): number {
  const t: number = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * Own: the lid keys, fractions of the contact. The upper lid closes past the
 * contact when the lower one has opened under a lowered gaze.
 */
const LID_KEYS = {
  upperClose: [0.25, 0.5, 0.75, 1, 1.5],
  lowerClose: [0.25, 0.5, 0.75, 1],
  open: [0.5, 1],
} as const;

/** Own: the gaze keys, fractions of the full turn. */
const EYE_KEYS: readonly number[] = [0.5, 1];

/**
 * Own: the lid's thickness over the globe, in globe radii, within which a
 * vertex keeps its clearance off the globe fully (2.5 mm on an adult globe),
 * and beyond which none (5 mm), where the brow and cheek stand off.
 */
const INNER: number = 1 / 6;
const OUTER: number = 1 / 3;

/** Own: the lid share past which a vertex takes no carried face shift. */
const SHARE_FADE: number = 0.05;

/**
 * MPFB2 drops shifts below `SIGNIFICANT_SHIFT_MINIMUM`, 0.0001 HM08 units,
 * 1e-5 m (mpfb2 d9648f3, `src/mpfb/services/faceservice.py`).
 */
const SIGNIFICANT_SHIFT: number = 1e-5;
