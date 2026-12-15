import type { AutoMovieHumanFeatureLaws } from "../../../generation/head/face/AutoMovieHumanFeatureLaws";

/** The features that are templates. Every share is f1's reading as the namespace states; the comment gives the millimetres it was read at. */
export const HUMAN_FEATURE_LAWS_LAWS: readonly AutoMovieHumanFeatureLaws.ILaw[] = [
  // Omphalion's hollow: 8.14 mm deep, half widths at half height 6.2 to 12.0 along and 8.2 across, at 0.6165 of a stature of 1,699.7 mm.
  { name: "navel", class: "pad", segment: "pelvis", landmarks: ["omphalion"], scale: "stature", along: 0.012, across: 0.011, height: -0.0048 },
  // The jugular notch's hollow: 3.64 mm deep, half widths 11.7 to 14.4 along the median and 8.9 across.
  { name: "sternal-notch", class: "bone", segment: "thorax", landmarks: ["suprasternale"], scale: "stature", along: 0.017, across: 0.012, height: -0.0021 },
  // The seventh cervical spine's mound: 0.88 mm, against a floor of 0.75 mm, half widths 8.3 to 11.5 mm; a marginal reading.
  { name: "cervicale", class: "bone", segment: "thorax", landmarks: ["cervicale"], scale: "stature", along: 0.013, across: 0.012, height: 0.00052 },
  // The clavicle's ridge: found over 86 of 120 mm, 3.37 mm at its greatest station (1.96 mean), half width at half height 10.6 mm.
  { name: "clavicle", class: "bone", segment: "thorax", landmarks: ["sternoclavicular", "acromion"], scale: "stature", across: 0.014, height: 0.002 },
  // The sternocleidomastoid's ridge: found over 108 of 114 mm, 4.45 mm at its greatest station (2.00 mean), half width 9.9 mm. A
  // muscle's belly does not thicken with fat, so its height is a tendon's class.
  { name: "sternocleidomastoid", class: "tendon", segment: "neck", landmarks: ["mastoid", "sternoclavicular"], scale: "stature", across: 0.013, height: 0.0026 },
  // The patella's mound: 1.72 mm, half widths 6.9 to 16.7 mm along the femur; across, 13.2 mm on the one side that closed inside the
  // window. Knee breadth 107.8 mm.
  { name: "patella", class: "bone", segment: "tibia", landmarks: ["midpatella"], scale: "knee", along: 0.24, across: 0.27, height: 0.016 },
  // The lateral malleolus's mound: 2.22 mm, half widths 9.6 to 12.3 along the shank and 9.2 to 10.5 mm across. Ankle breadth 53.6 mm.
  { name: "malleolus-lateral", class: "bone", segment: "tibia", landmarks: ["malleolusLateral"], scale: "ankle", along: 0.45, across: 0.4, height: 0.042 },
  // The medial malleolus's mound: 1.84 mm, half widths 6.0 to 11.4 along and 4.9 to 5.9 mm across, the last under one facet of the
  // reference (8.9 mm), so its breadth is a lower bound.
  { name: "malleolus-medial", class: "bone", segment: "tibia", landmarks: ["malleolusMedial"], scale: "ankle", along: 0.36, across: 0.22, height: 0.034 },
  // The hollow between the medial malleolus and the Achilles tendon: 2.34 mm deep, half widths 13.2 to 21.1 along and 5.0 mm across.
  { name: "retromalleolar-hollow-medial", class: "pad", segment: "tibia", landmarks: ["retromalleolarMedial"], scale: "ankle", along: 0.7, across: 0.21, height: -0.044 },
];
