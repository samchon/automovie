import type { QuadrupedProportionsLimbValues } from "./QuadrupedProportionsLimbValues";

/**
 * The dm_control dog's limb segments at its zero pose, seen from the side: each
 * segment's length in metres and its direction, degrees from straight down
 * toward the front, from the top of each limb down.
 *
 * Source: `dm_control/suite/dog.xml` at `f71c077d23` (Apache-2.0). No body is
 * turned at the zero pose, so a segment runs from a body's origin to its
 * child's position, or to the palm or sole site: the humerus to the lower arm,
 * the forearm to the hand, the metacarpus to the finger and the finger to the
 * palm; the femur to the lower leg, the tibia to the foot, the metatarsus to
 * the toe and the toe to the sole. `scapula` is the direction of the blade,
 * from the scapula to the upper arm. The joint ranges of that dog are offsets
 * from this pose.
 *
 * Each length is `hypot(ahead, down)` and each angle `atan2(ahead, down)` of the
 * source's offsets `[ahead, down]` in metres: [-0.05, 0.145], [0.003, 0.19],
 * [0.02, 0.06] and [0.02, 0.024] in front, [-0.023037, 0.16702], [-0.17914,
 * 0.13824], [-0.015043, 0.11993] and [0.026, 0.033] behind.
 */
export const DOG_LIMB_SEGMENTS: Readonly<{
  scapula: number;
  fore: Readonly<{
    lengths: QuadrupedProportionsLimbValues;
    angles: QuadrupedProportionsLimbValues;
  }>;
  hind: Readonly<{
    lengths: QuadrupedProportionsLimbValues;
    angles: QuadrupedProportionsLimbValues;
  }>;
}> = {
  scapula: 29.982,
  fore: {
    lengths: [
      0.15337861650177967, 0.1900236827345476, 0.06324555320336758,
      0.03124099870362662,
    ],
    angles: [
      -19.025606037568686, 0.9045950337326875, 18.43494882292201,
      39.80557109226519,
    ],
  },
  hind: {
    lengths: [
      0.16860125672426052, 0.22627734575074016, 0.12086975117455979,
      0.04201190307520001,
    ],
    angles: [
      -7.853232043356068, -52.343099652262815, -7.149357924169215,
      38.23382517744694,
    ],
  },
};
