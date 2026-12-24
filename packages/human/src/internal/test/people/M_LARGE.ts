import type { IMotionHumanPerson } from "./IMotionHumanPerson";

/**
 * The tallest and heaviest man (1.91 m, 118 kg) of the ANSUR 1988 boundary
 * population: Human parameters in millimetres, rounded to a hundredth, and mass in
 * kilograms.
 *
 * The numbers were calculated once. Body, hands, feet, head length, breadth and
 * girth and the ears are the means of the survey for the given stature and mass
 * under a joint normal distribution of its measures. Other measures of the face are
 * published means, scaled by the breadth or the height of the face. The fat share
 * follows from the body mass index (Deurenberg et al. 1991).
 */
export const M_LARGE: IMotionHumanPerson = {
  mass: 118.34129140566047,
  params: {
    body: {
      anatomy: {
        sex: "male",
        bodyFatPercentage: 28.93,
        inseam: 849.64,
        stature: 1911.203082,
        biacromialBreadth: 432.45,
        chestCircumference: 1205.7,
        bustPointWidth: 258.62,
        underbustCircumference: 1111.15,
        backNeckToWaist: 437.89,
        sideNeckToBustPoint: 317.25,
        waistCircumference: 1029.77,
        hipCircumference: 1177.04,
        neckBaseCircumference: 465.88,
        neckCircumference: 437.51,
        upperArmLength: 375.34,
        forearmLength: 300.23,
        elbowCircumference: 334,
        wristCircumference: 198.97,
        thighCircumference: 749.86,
        kneeCircumference: 453.91,
        calfCircumference: 452.31,
        handCircumference: 239.72,
        upperArmCircumference: 419.99,
        forearmCircumference: 350.99,
      },
    },
    head: {
      length: 206.92,
      cephalicIndex: 76.27,
      circumference: 595.91,
      height: 252.98,
      faceHeight: 135.41,
      faceWidth: 150.32,
      mandibularWidth: 111.83,
      minimumFrontalWidth: 119.21,
      mouthOpening: 55.3,
      mandibularLaterotrusion: 10.4,
      face: {
        eyePair: {
          left: { palpebralFissureLength: 30.82, palpebralFissureHeight: 12.42 },
          right: { palpebralFissureLength: 30.82, palpebralFissureHeight: 12.42 },
        },
        intercanthalWidth: 34.99,
        nose: { width: 38.63, height: 60.25, protrusion: 22.36 },
        mouth: { width: 54.47, upperVermilionHeight: 7.98, lowerVermilionHeight: 9.26 },
      },
      earPair: {
        left: { length: 67.44, breadth: 30.78, protrusion: 23.41 },
        right: { length: 67.44, breadth: 30.78, protrusion: 23.41 },
      },
    },
    extremities: {
      hands: {
        left: { handLength: 214.68, palmLength: 129.38, handBreadth: 100.56, thumbLength: 77.07 },
        right: { handLength: 214.68, palmLength: 129.38, handBreadth: 100.56, thumbLength: 77.07 },
      },
      feet: {
        left: { footLength: 299.02, footBreadth: 112.64, ankleHeight: 73.54 },
        right: { footLength: 299.02, footBreadth: 112.64, ankleHeight: 73.54 },
      },
    },
  },
};
