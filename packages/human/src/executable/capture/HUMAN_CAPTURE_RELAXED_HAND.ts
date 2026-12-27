import type { HumanCaptureStance } from "./HumanCaptureStance";

/** Ends of the ranges that the shares of a stance count from, in degrees: knuckle, middle joint and end joint of a finger. */
const [KNUCKLE, MIDDLE, END]: readonly [number, number, number] = [90, 115, 90];
/** The same for the way in which a finger leaves the middle one. */
const SPREAD: number = 30;

/** The finger bends by so many degrees at its three joints and leans by others towards the middle finger. */
function bend(finger: string, [knuckle, middle, end]: readonly [number, number, number], lean: number): HumanCaptureStance {
  return {
    [`${finger}Proximal`]: [knuckle / KNUCKLE, -lean / SPREAD], [`${finger}Intermediate`]: [middle / MIDDLE], [`${finger}Distal`]: [end / END],
  };
}

/**
 * The hand of a relaxed hanging arm. Its own weight and the pull of the resting muscles bend it.
 *
 * Source: Lee and Jung 2014, Int J Occup Saf Ergon 20(1):91-101, 20 men and 20 women whose arm hung with the palm at the
 * thigh. The wrist was extended by 16 degrees, and the joints of the fingers were bent by the means that stand below.
 *
 * ESTIMATE: the fingers touch each other nearly, for no survey states their spread. The knuckles of the average woman stand
 * 22 mm apart and her fingers are 17 to 20 mm broad at the middle joints, where they are broadest. The others lean to the
 * middle finger by the angles that leave less than half a millimetre there. The thumb is nearly straight and lies along the
 * index finger, with its tip a finger's breadth beside the middle joint. The rig bends all joints of the thumb out of the
 * palm, and its bound thumb stands 21 degrees out of it, so the root turns back by 20.
 */
export const HUMAN_CAPTURE_RELAXED_HAND: HumanCaptureStance = {
  Hand: [-16 / 80, null],
  ...bend("Index", [27, 26, 10], 5), ...bend("Middle", [32, 27, 10], 0), ...bend("Ring", [24, 32, 8], 4), ...bend("Little", [29, 34, 12], 12.5),
  ThumbMetacarpal: [-20 / 25, -1.5 / 26.5], ThumbProximal: [10 / 55], ThumbDistal: [5 / 90],
};
