import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Rom } from "@automovie/human";
import type {
  IAutoMovieCompilerFinding, IAutoMovieJointPose, IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult, IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { type IRig, rigSite } from "../performance/retainedRigs";

const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const zero = { x: 0, y: 0, z: 0 };

export function prepareLieDown(
  action: IHumanAction,
  part: Extract<IHumanAction.Part, { type: "lieDown" }>,
  rig: IRig, placement: Frame, entered: readonly IAutoMovieJointPose[],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action: name, instants, interval } = action.row;
  const { route, start, on } = part.props;
  const fail = (reason: string) => motionFailure("motion.lieDown", "parameter", name,
    "a standing descent to the floor", reason, ["props", "route"]);
  const geometry = rig.geometry ?? rig.segments;
  if (!geometry || !rig.skeleton || !rig.resolve || on || action.row.entryBase !== "standing")
    return fail("A floor descent needs standing geometry and a level ground plane.");
  const supine = route.length === 2 && route[0]?.posture === "sit" && route[1]?.posture === "supine";
  const prone = route.length === 3 && route[0]?.posture === "kneel" &&
    route[1]?.posture === "quadruped" && route[2]?.posture === "prone";
  if (!supine && !prone) return fail("The route needs a seated roll or a kneeling transfer through both hands.");
  const times = new Map(instants.map((item) => [item.name, item.filmSecond]));
  const knots = [start, ...route.map((item) => item.time)].map((key) => times.get(key) ?? NaN);
  if (knots.some((time, i) => !Number.isFinite(time) || (i > 0 && time <= knots[i - 1]!)))
    return fail("The floor stages must be strictly ordered.");
  const skeleton = rig.skeleton.id;
  const solve = rig.resolve;
  const rest = solve({ skeleton, root: null, joints: [...entered] });
  const point = (id: string): Vector => rigSite(rig, rest, id)!.position;
  const hips = point("hips");
  const seat = point("seat");
  const heel = point("heelLeft");
  const knee = point("leftLowerLeg");
  const hip = point("leftUpperLeg");
  const thigh = V.subtract(knee, hip);
  const lower = V.subtract(heel, knee);
  const world = Rigid.prepareCompose(placement);
  const support = { kind: "ground" as const, height: placement.position.y };
  const contacts: Reader.IContact[] = [];
  const base = { performer, action: name, support, counterpart: null };
  const sides = ["left", "right"] as const;
  const left = rig.skeleton.bones.find((item) => item.bone === "leftUpperLeg");
  const right = rig.skeleton.bones.find((item) => item.bone === "rightUpperLeg");
  // Fold both hips to their common clinical limit to bring the heels as
  // close to the seat as the standing rig allows. Rotate the shank about
  // the knee until the heel and seat lie on the same horizontal plane.
  const flex = Math.min((left?.constraint ?? Rom.leftUpperLeg)?.flexion?.max ?? 0,
    (right?.constraint ?? Rom.rightUpperLeg)?.flexion?.max ?? 0);
  // Find the common supporting line of the folded thighs and the seat.
  // Each hull vertex contributes y + z*tan(tilt) relative to the
  // seat socket. Intersect the forward and rear bearing lines and
  // minimize the maximum error between socket and exterior height.
  let tilt = 0, gap = 0;
  if (supine) {
    const folded = solve({ skeleton, root: null, joints: joints(flex, 0, 0) });
    let rear = 0;
    const vertices: Vector[] = [];
    for (const segment of geometry.segments) {
      if (segment.bone !== "hips" && !segment.bone.endsWith("UpperLeg")) continue;
      const carrier = Rigid.prepareCompose(rigSite(rig, folded, segment.bone)!);
      for (const shape of segment.shapes) {
        if (shape.kind !== "hull") continue;
        const place = Rigid.preparePoint(carrier(shape.transform));
        for (const p of shape.points) {
          const v = V.subtract(place(p), seat);
          if (v.y <= 0 && v.z < 0) rear = Math.max(rear, -v.z);
          if (v.y < 0 && v.z > 0) vertices.push(v);
        }
      }
    }
    if (rear > 0) {
      const slope = vertices.reduce((m, v) => Math.max(m, -v.y / (v.z + rear)), 0);
      tilt = Math.atan(slope) / Q.DEG2RAD;
      gap = rear * Math.sin(tilt * Q.DEG2RAD) / 2;
    }
  }
  const raised = Q.rotateVector(pitch(-flex - tilt), thigh);
  const drop = Q.rotateVector(pitch(-tilt), V.subtract(hip, seat)).y + raised.y + gap;
  const shin = (Math.acos(drop / Math.hypot(lower.y, lower.z)) + Math.atan2(-lower.z, -lower.y)) / Q.DEG2RAD;
  if (supine && !(shin >= 0 && shin <= flex)) return fail("The bent legs cannot place the heels at seat contact.");
  const seated = supine ? V.subtract(heel, V.add(Q.rotateVector(pitch(-tilt), hip),
    V.add(raised, Q.rotateVector(pitch(-shin), lower)))) : zero;
  const pelvis = V.add(seated, Q.rotateVector(pitch(-tilt), hips));
  const jerk = Sampling.prepareMinimumJerk();
  const bones = new Set(entered.map((joint) => joint.bone));
  if ([...bones].some((bone) => /Leg|Foot/.test(bone))) return fail("The legs must enter in their neutral stance.");
  function joints(hipAngle: number, kneeAngle: number, arm: number): IAutoMovieJointPose[] {
    const result: IAutoMovieJointPose[] = [];
    for (const side of sides) {
      result.push({ bone: `${side}UpperLeg`, flexion: hipAngle, abduction: 0, twist: 0 },
        { bone: `${side}LowerLeg`, flexion: kneeAngle, abduction: 0, twist: 0 },
        { bone: `${side}UpperArm`, flexion: arm, abduction: 0, twist: 0 });
    }
    return result;
  }
  // Fit the floor to the exterior of the posed solids once per bearing.
  function height(angle: number, pose: IAutoMovieJointPose[]): number {
    const frames = solve({ skeleton, root: null, joints: pose });
    const turn = Rigid.prepareCompose({ position: zero, rotation: pitch(angle) });
    let low = Infinity;
    for (const segment of geometry!.segments) {
      const local = rigSite(rig, frames, segment.bone);
      if (!local) continue;
      const carrier = turn(local);
      for (const shape of segment.shapes)
        low = Math.min(low, Physics.preparePhysicalShapeBounds(shape)(carrier).min.y);
    }
    return Q.rotateVector(pitch(angle), hips).y - low;
  }
  const finalAngle = supine ? -90 : 90;
  const finalHeight = height(finalAngle, joints(0, 0, 0));
  const kneeling = prone ? height(0, joints(0, 90, 0)) : 0;
  const hands = prone ? height(90, joints(90, 90, 90)) : 0;
  if (![finalHeight, kneeling, hands].every(Number.isFinite)) return fail("The body has no finite bearing surface.");
  const first = knots[1]!, last = knots.at(-1)!;
  if (supine) {
    for (const side of sides) contacts.push({ ...base, part: `${side}Foot`, kind: "pivot",
      start: knots[0]!, end: Math.min(first, interval.end) });
    if (first <= interval.end) contacts.push({ ...base, part: "seat", kind: "seat", start: first, end: first,
      material: { bone: "hips", point: Rigid.preparePoint(placement)({
        ...V.add(Q.rotateVector(pitch(-tilt), seat), seated), y: 0 }),
        normal: { x: 0, y: 1, z: 0 }, clearance: -gap } });
  }
  if (last <= interval.end) contacts.push({ ...base, part: supine ? "back" : "chest", kind: "lie",
    start: last, end: interval.end });
  function share(i: number, time: number): number {
    return jerk.share(Math.max(0, Math.min(1, (time - knots[i]!) / (knots[i + 1]! - knots[i]!))));
  }
  function at(second: number): ITravelPose {
    const a = share(0, second), b = share(1, second), c = prone ? share(2, second) : 0;
    const angle = finalAngle * b - tilt * (a - b);
    const rotation = pitch(angle);
    let position: Vector;
    if (supine && second <= first) {
      const upper = Q.rotateVector(pitch(-a * (flex + tilt)), thigh);
      const shinToHeel = Q.rotateVector(pitch(-a * shin), lower);
      position = V.subtract(heel, V.add(Q.rotateVector(rotation, hip), V.add(upper, shinToHeel)));
    } else {
      const y = supine ? pelvis.y + b * (finalHeight - pelvis.y)
        : hips.y + a * (kneeling - hips.y) + b * (hands - kneeling) + c * (finalHeight - hands);
      position = V.subtract({ x: hips.x, y, z: pelvis.z }, Q.rotateVector(rotation, hips));
    }
    return { root: world({ position, rotation }), velocity: null, angularVelocity: zero, limbs: {},
      joints: supine ? joints(flex * (a - b), (flex + tilt - shin) * (a - b), 0)
        : joints(90 * (b - c), 90 * (a - c), 90 * (b - c)) };
  }
  return { success: true, value: { at, contacts, knots, footfalls: [] } };
}
