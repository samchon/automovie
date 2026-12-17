import type { IHumanTwistSegment } from "./IHumanTwistSegment";

/** The fractions of a segment's twist that its four joints take. */
const FRACTIONS: readonly number[] = [0.05, 0.3333333, 0.6666667, 0.95];

/**
 * The limb segments that spread their twist over helpers.
 *
 * Source: NVIDIA SOMA-X (01ab5b5, Apache-2.0),
 * `assets/SOMA_procedural_transforms.json`, its `segments` and the twist
 * joints' coefficients. Its Arm and Leg are `reverse` segments, which give back
 * their own twist towards their parent. Its ForeArm and Shin take up the twist
 * of the Hand and Foot.
 *
 * Two entries follow where a Human's joints turn. The Human's forearm bone
 * carries the pronation that SOMA-X leaves to the hand. The elbow has no
 * twist, so the upper arm reads no end.
 */
export const HUMAN_TWIST_SEGMENTS: readonly IHumanTwistSegment[] = [
  {
    start: "UpperArm",
    tip: "LowerArm",
    parent: "Shoulder",
    spreadsEnd: false,
    carriesEnd: false,
    fractions: FRACTIONS,
  },
  {
    start: "LowerArm",
    tip: "Hand",
    parent: "UpperArm",
    spreadsEnd: true,
    carriesEnd: true,
    fractions: FRACTIONS,
  },
  {
    start: "UpperLeg",
    tip: "LowerLeg",
    parent: "hips",
    spreadsEnd: true,
    carriesEnd: false,
    fractions: FRACTIONS,
  },
  {
    start: "LowerLeg",
    tip: "Foot",
    parent: null,
    spreadsEnd: true,
    carriesEnd: false,
    fractions: FRACTIONS,
  },
];
