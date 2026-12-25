import type { IHumanTwistSegment } from "./IHumanTwistSegment";

/** The fractions of a segment's twist that its four joints take. */
const FRACTIONS: readonly number[] = [0.05, 0.3333333, 0.6666667, 0.95];

/**
 * The segments of a Human that spread their twist over helpers, each by its own row.
 *
 * Source: the segments of NVIDIA SOMA-X (Apache-2.0) and the coefficients of their twist
 * joints. Its Arm and Leg are `reverse` segments, which give back their own twist towards
 * their parent. Its ForeArm and Shin take up the twist of the Hand and Foot.
 *
 * Three entries are our adaptation and not SOMA-X's. Its forearm joint holds no
 * pronation, which its hand brings, while a Human's forearm bone turns with the
 * pronation. So the forearm is read without its own twist (`carriesEnd`), and
 * the upper arm does not take up the forearm's. No open rig that does the same
 * has been found. Its shin joint holds no turn either, while a Human's turns as the
 * knee bends. That turn happens at the knee, so the thigh does not take it up.
 *
 * @reference [SOMA-X](https://github.com/NVlabs/SOMA-X): the twist segments and their
 * coefficients
 */
export const HUMAN_TWIST_SEGMENTS: readonly IHumanTwistSegment[] = (
  ["left", "right"] as const
).flatMap((side): IHumanTwistSegment[] => [
  {
    start: `${side}UpperArm`,
    tip: `${side}LowerArm`,
    parent: `${side}Shoulder`,
    spreadsEnd: false,
    carriesEnd: false,
    fractions: FRACTIONS,
  },
  {
    start: `${side}LowerArm`,
    tip: `${side}Hand`,
    parent: `${side}UpperArm`,
    spreadsEnd: true,
    carriesEnd: true,
    fractions: FRACTIONS,
  },
  {
    start: `${side}UpperLeg`,
    tip: `${side}LowerLeg`,
    parent: "hips",
    spreadsEnd: false,
    carriesEnd: false,
    fractions: FRACTIONS,
  },
  {
    start: `${side}LowerLeg`,
    tip: `${side}Foot`,
    parent: null,
    spreadsEnd: true,
    carriesEnd: false,
    fractions: FRACTIONS,
  },
]);
