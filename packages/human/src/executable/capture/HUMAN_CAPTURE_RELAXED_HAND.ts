import type { HumanCaptureStance } from "./HumanCaptureStance";

/** Ends of the ranges that the shares of a stance count from, in degrees: knuckle, middle joint and end joint of a finger. */
const [KNUCKLE, MIDDLE, END]: readonly [number, number, number] = [90, 115, 90];

/** The finger lies along the hand and bends by so many degrees at its three joints. */
function bend(finger: string, [knuckle, middle, end]: readonly [number, number, number]): HumanCaptureStance {
  return { [`${finger}Proximal`]: [knuckle / KNUCKLE, 0], [`${finger}Intermediate`]: [middle / MIDDLE], [`${finger}Distal`]: [end / END] };
}

/**
 * The hand of a relaxed hanging arm. Its own weight and the pull of the resting muscles bend it.
 *
 * Source: Lee and Jung 2014, Int J Occup Saf Ergon 20(1):91-101, 20 men and 20 women whose arm hung with the palm at the
 * thigh. The wrist was extended by 16 degrees. The means of the fingers are the straight end of what is published: index
 * 27, 26 and 10 degrees, middle finger 32, 27 and 10, ring finger 24, 32 and 8, little finger 29, 34 and 12, thumb 47, 43 and 9.
 *
 * ESTIMATE: the middle joints bend by some 7 to 11 degrees more. With the means the hand would hang 173 mm below the wrist,
 * and 71 standing men had it at 149, for 195 with straight fingers (Garrett 1971, AMRL-TR-67-217).
 *
 * The root of the thumb stands 45 degrees out of the plane of the palm, 21 of them in the bound hand. ESTIMATE: the fingers
 * lie side by side. No survey states their spread.
 */
export const HUMAN_CAPTURE_RELAXED_HAND: HumanCaptureStance = {
  Hand: [-16 / 80, null],
  ...bend("Index", [28, 33, 10]), ...bend("Middle", [32, 38, 12]), ...bend("Ring", [26, 43, 13]), ...bend("Little", [25, 42, 17]),
  ThumbMetacarpal: [24 / 42], ThumbProximal: [43 / 55], ThumbDistal: [9 / 90],
};
