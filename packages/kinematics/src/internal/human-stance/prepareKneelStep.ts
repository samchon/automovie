import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTwoBoneReachOperations as Triangle,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanJoints as Joints,
} from "@automovie/interface";

import type { ISupportInput } from "../human-support/ISupportInput";
import type { prepareStanceShin } from "./prepareStanceShin";

/** Half kneel places the supporting knee over its ankle and the folded knee under its hip. */
export function prepareKneelStep(
  input: ISupportInput, side: AutoMovieHumanSide,
  folded: NonNullable<NonNullable<ReturnType<typeof prepareStanceShin>>["flexion"]>,
) {
  const { bones } = input;
  const other = side === "left" ? "right" : "left";
  function leg(s: AutoMovieHumanSide) {
    const hip = bones[Index[`${s}UpperLeg` as const]]?.worldPosition;
    const knee = bones[Index[`${s}LowerLeg` as const]]?.worldPosition;
    const ankle = bones[Index[`${s}Foot` as const]]?.worldPosition;
    if (!hip || !knee || !ankle) return undefined;
    const a = V.distance(hip, knee), b = V.distance(knee, ankle);
    if (!(a > 0 && b > 0)) return undefined;
    return { hip, ankle, a, b };
  }
  const front = leg(other), rear = leg(side);
  if (!front || !rear) return undefined;
  const station = { ...rear.hip, z: front.ankle.z - front.a };
  const target = V.add(station, folded.offset);
  // The former kneel law (aae68a6b2c^, KNEEL_LEG_REACH and
  // KNEEL_FOOT_CLEARANCE) uses 98% extension and 15% shank clearance.
  const reach = (a: number, b: number, z: number) => Math.sqrt(
    (0.98 * (a + b)) ** 2 - z * z,
  );
  const trail = Q.rotateVector(
    Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(folded.knee),
    { x: 0, y: -rear.b, z: 0 },
  );
  const behind = trail.z;
  const ahead = front.ankle.z - station.z;
  const ankleY = trail.y - folded.offset.y;
  const hipY = Math.min(
    front.ankle.y + reach(front.a, front.b, ahead),
    ankleY + reach(rear.a, rear.b, behind),
  );
  if (!Number.isFinite(hipY)) return undefined;
  const step: Joints.Angles = {};
  for (const [name, chain, z, down, toes] of [
    [side, rear, behind, hipY - ankleY, folded.toe],
    [other, front, ahead, hipY - front.ankle.y, 0],
  ] as const) {
    const { lift, bend } = Triangle.prepareSolveTwoBoneIK(chain.a, chain.b)(
      Math.hypot(down, z),
    );
    const hip = lift + Math.atan2(z, down) / Q.DEG2RAD;
    step[`${name}UpperLeg`] = [hip, 0, 0];
    step[`${name}LowerLeg`] = [180 - bend, 0, 0];
    step[`${name}Foot`] = [180 - bend - hip - toes, 0, 0];
    step[`${name}Toes`] = [toes, 0, 0];
  }
  return { target, step, lift: 0.15 * rear.b };
}
