import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type { IAutoMovieJointPose } from "@automovie/interface";

import { poseCurve } from "../human-action/poseCurve";

/**
 * Veloren e9bd5eb voxygen/anim/src/character/jump.rs:145-147 supplies
 * the two shoulder swing extrema (radians). Use the same excursion on both
 * sides for a bilateral push, with the measured compression clock rather
 * than Veloren's alternating lead. Flexion is in clinical degrees.
 */
export function aerialSwing(entered: readonly IAutoMovieJointPose[]) {
  const amplitude = 0.4 / Q.DEG2RAD;
  const shoulders = (["leftUpperArm", "rightUpperArm"] as const).map((bone) => {
    const prior = entered.find((joint) => joint.bone === bone);
    const rest = AutoMovieHumanoidRestFrame[bone];
    return {
      bone,
      flexion: prior?.flexion ?? rest?.flexion?.neutral ?? 0,
      abduction: prior?.abduction ?? rest?.abduction?.neutral ?? 0,
      twist: prior?.twist ?? rest?.twist?.neutral ?? 0,
    };
  });
  return {
    release: shoulders.map((joint) => ({
      ...joint,
      flexion: amplitude,
      abduction: 0,
    })),
    prepare(start: number, low: number, end: number) {
      const curves = shoulders.map(({ bone, flexion, abduction, twist }) => ({
        bone,
        twist,
        swing: poseCurve([
          { second: start, value: flexion, velocity: 0 },
          { second: low, value: -amplitude, velocity: 0 },
          { second: end, value: amplitude, velocity: 0 },
        ]),
        spread: poseCurve([
          { second: start, value: abduction, velocity: 0 },
          { second: low, value: 0, velocity: 0 },
          { second: end, value: 0, velocity: 0 },
        ]),
      }));
      return (t: number, left: boolean) =>
        curves.map(({ bone, twist, swing, spread }) => ({
          bone,
          twist,
          flexion: swing.at(t, left).value,
          abduction: spread.at(t, left).value,
        }));
    },
  };
}
