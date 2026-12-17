import type { QuadrupedChainOffsets } from "./QuadrupedChainOffsets";

/**
 * The dm_control dog's limb segments at its zero pose, seen from the side: each
 * segment's end from its top, in metres ahead and down, from the top of each
 * limb down.
 *
 * Source: `dm_control/suite/dog.xml` at `f71c077d23` (Apache-2.0). No body is
 * turned at the zero pose, so a segment runs from a body's origin to its
 * child's position, or to the palm or sole site: the humerus to the lower arm,
 * the forearm to the hand, the metacarpus to the finger and the finger to the
 * palm; the femur to the lower leg, the tibia to the foot, the metatarsus to
 * the toe and the toe to the sole. `scapula` is the direction of the blade,
 * from the scapula to the upper arm, degrees from straight down toward the
 * front. The joint ranges of that dog are offsets from this pose.
 */
export const DOG_LIMB_SEGMENTS: Readonly<{
  scapula: number;
  fore: Readonly<{ offsets: QuadrupedChainOffsets }>;
  hind: Readonly<{ offsets: QuadrupedChainOffsets }>;
}> = {
  scapula: 29.982,
  fore: {
    offsets: [
      { ahead: -0.05, down: 0.145 },
      { ahead: 0.003, down: 0.19 },
      { ahead: 0.02, down: 0.06 },
      { ahead: 0.02, down: 0.024 },
    ],
  },
  hind: {
    offsets: [
      { ahead: -0.023037, down: 0.16702 },
      { ahead: -0.17914, down: 0.13824 },
      { ahead: -0.015043, down: 0.11993 },
      { ahead: 0.026, down: 0.033 },
    ],
  },
};
