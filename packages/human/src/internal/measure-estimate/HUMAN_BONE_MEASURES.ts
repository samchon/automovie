import type { HumanMeasureName } from "./HumanMeasureName";

/**
 * Measures that bones carry, whatever flesh lies over them.
 *
 * Their two ends are points or edges of bone that a calliper or a rod finds through the
 * skin. A head's girth goes over a scalp as thin on a heavy head as on a slight one. The
 * side neck point is a point of the skin. It counts here because it is a level of the
 * same ring as cervicale, which would tilt if only one of the two rose with the flesh.
 *
 * Every other measure takes in flesh. So do the breadth over the knee, whose sides carry
 * fat, the greatest breadth of hand, foot and thumb, and the heights of a level that the
 * skin decides: the armpit, the waist, the fold of the buttock, the fullest calf and the crotch.
 */
export const HUMAN_BONE_MEASURES: ReadonlySet<HumanMeasureName> = new Set<HumanMeasureName>([
  "stature", "cervicaleHeight", "sideNeckPointHeight", "suprasternaleHeight", "acromialHeight", "midpatellaHeight", "ankleHeight",
  "biacromialBreadth", "bicristalBreadth", "elbowBreadth", "wristBreadth", "bimalleolarBreadth", "heelBreadth",
  "upperArmLength", "forearmLength", "handLength", "palmLength", "footLength", "ballOfFootLength", "instepLength",
  "headLength", "headBreadth", "headCircumference", "faceWidth",
]);
