import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieHumanSex } from "@automovie/interface";

import type { HumanMeasureName } from "./HumanMeasureName";

type Growth = (stature: number, sex: AutoMovieHumanSex) => number;

const line = (share: number, added: number): Growth => (stature) => share * stature + added;

/**
 * Measures of children over their stature, in millimetres, and their mass in kilograms. ESTIMATE: the lines through the means of statures
 * from 930 to 1400 in two surveys. A height misses none of these means by more than 17, a girth none by more than 15 and a breadth none
 * by more than 6. Where the grown people of the same survey differ from the adults of `HUMAN_MEASURE_TABLE`, by its way of measuring, the
 * line is brought over by their proportion. The length, breadth and girth of the head have none, for the line of the adults runs within 2 % of
 * the same surveys.
 *
 * - O'Brien and Girshick 1941 (USDA Miscellaneous Publication 366, 147,000 children of 4 to 17 years): cervicale, the waist at the lowest rib,
 *   the tape along the back, the base of the neck, the elbow, the knee and the crotch length.
 * - Snyder et al. 1977 (UM-HSRI-77-17, 4,127 children): the rest. The survey took no acromion, which lies 3 to 4 over suprasternale in adults.
 */
export const HUMAN_STATURE_GROWTH: Readonly<Partial<Record<HumanMeasureName, Growth>>> = {
  mass: (stature) => 15.9 * AutoMovieGeometryMath.pow(stature / 1000, 2.2),
  cervicaleHeight: line(0.93, -115),
  suprasternaleHeight: line(0.862, -80),
  acromialHeight: line(0.862, -80),
  axillaHeight: line(0.825, -110),
  waistHeight: line(0.75, -160),
  glutealFurrowHeight: line(0.589, -178),
  midpatellaHeight: line(0.351, -83),
  calfHeight: line(0.247, -70),
  ankleHeight: line(0.035, 5),
  backNeckToWaist: line(0.185, 47),
  crotchLength: line(0.318, 56),
  biacromialBreadth: line(0.192, 40),
  bideltoidBreadth: line(0.207, 57),
  bicristalBreadth: line(0.11, 60),
  neckCircumference: line(0.095, 143),
  neckBaseCircumference: line(0.127, 130),
  chestCircumference: line(0.385, 138),
  chestBreadth: line(0.125, 46),
  waistCircumference: line(0.3075, 187),
  hipCircumference: line(0.43, 105),
  hipBreadth: line(0.143, 44),
  // The only girth that differs by the sex of a child.
  thighCircumference: (stature, sex) => 0.306 * stature + { female: 14, male: -1 }[sex],
  kneeCircumference: line(0.1835, 41),
  calfCircumference: line(0.1605, 48),
  ankleCircumference: line(0.083, 59),
  bimalleolarBreadth: line(0.0192, 31),
  footLength: line(0.156, 5),
  footBreadth: line(0.047, 15.5),
  upperArmLength: line(0.209, -25),
  forearmLength: line(0.156, -7),
  upperArmCircumference: line(0.112, 61),
  forearmCircumference: line(0.091, 68),
  elbowCircumference: line(0.111, 45),
  wristCircumference: line(0.0505, 63),
  wristBreadth: line(0.015, 23),
  handLength: line(0.102, 13),
  handBreadth: line(0.04, 15),
  thumbBreadth: line(0.0096, 5.6),
  // ESTIMATE: neither survey took these. Each has the adults' proportion to a measure beside it: the chest, the tape along the back, the
  // waist, the hip, the upper arm, the elbow, the hand, the knee, the ankle, the foot, the crotch length and the heights of the furrow and the ankle.
  underbustCircumference: line(0.36, 129),
  chestDepth: line(0.095, 34),
  bustPointWidth: line(0.0825, 30),
  sideNeckToBustPoint: line(0.13, 33),
  waistBreadth: line(0.108, 65),
  waistDepth: line(0.083, 50),
  buttockDepth: line(0.105, 26),
  axillaryArmCircumference: line(0.115, 63),
  elbowBreadth: line(0.029, 11.5),
  handCircumference: line(0.094, 35),
  palmLength: line(0.061, 8),
  lowerThighCircumference: line(0.187, 42),
  kneeBreadth: line(0.047, 10.5),
  heelBreadth: line(0.0186, 30),
  heelAnkleCircumference: line(0.195, 6),
  instepLength: line(0.114, 4),
  ballOfFootLength: line(0.1155, 4),
  ballOfFootCircumference: line(0.1165, 38),
  posteriorCrotchLength: line(0.159, 28),
  inseam: line(0.569, -183),
};
