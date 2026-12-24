import type { IMotionHumanPerson } from "./IMotionHumanPerson";

/**
 * The shortest and lightest woman (1.48 m, 38 kg) of the ANSUR 1988 boundary
 * population: Human parameters in millimetres, rounded to a hundredth, and mass in
 * kilograms.
 *
 * The numbers were calculated once. Body, hands, feet, head length, breadth and
 * girth and the ears are the means of the survey for the given stature and mass
 * under a joint normal distribution of its measures. Other measures of the face are
 * published means, scaled by the breadth or the height of the face. The fat share
 * follows from the body mass index (Deurenberg et al. 1991).
 */
export const F_SMALL: IMotionHumanPerson = {
  mass: 37.69078758176998,
  params: {
    body: {
      anatomy: {
        sex: "female",
        bodyFatPercentage: 21.23,
        inseam: 644.58,
        stature: 1481.427096,
        biacromialBreadth: 335.16,
        chestCircumference: 777.79,
        bustPointWidth: 166.44,
        underbustCircumference: 660.65,
        backNeckToWaist: 343.19,
        sideNeckToBustPoint: 232.71,
        waistCircumference: 599.64,
        hipCircumference: 825.5,
        neckBaseCircumference: 312.09,
        neckCircumference: 283.91,
        upperArmLength: 284.13,
        forearmLength: 221.58,
        elbowCircumference: 201,
        wristCircumference: 135.43,
        thighCircumference: 473.82,
        kneeCircumference: 310.49,
        calfCircumference: 302.98,
        handCircumference: 170.01,
        upperArmCircumference: 210,
        forearmCircumference: 200.96,
      },
    },
    head: {
      length: 179.91,
      cephalicIndex: 78.44,
      circumference: 527.18,
      height: 212.95,
      faceHeight: 111.76,
      faceWidth: 125.32,
      mandibularWidth: 92.58,
      minimumFrontalWidth: 100.69,
      mouthOpening: 50.5,
      mandibularLaterotrusion: 10.3,
      face: {
        eyePair: {
          left: { palpebralFissureLength: 26.53, palpebralFissureHeight: 11.1 },
          right: { palpebralFissureLength: 26.53, palpebralFissureHeight: 11.1 },
        },
        intercanthalWidth: 29.87,
        nose: { width: 31.11, height: 51.55, protrusion: 19.04 },
        mouth: { width: 45.91, upperVermilionHeight: 6.97, lowerVermilionHeight: 8.01 },
      },
      earPair: {
        left: { length: 56.65, breadth: 25.97, protrusion: 21.23 },
        right: { length: 56.65, breadth: 25.97, protrusion: 21.23 },
      },
    },
    extremities: {
      hands: {
        left: { handLength: 165.24, palmLength: 99.18, handBreadth: 72.78, thumbLength: 58 },
        right: { handLength: 165.24, palmLength: 99.18, handBreadth: 72.78, thumbLength: 58 },
      },
      feet: {
        left: { footLength: 223.67, footBreadth: 81.92, ankleHeight: 56.04 },
        right: { footLength: 223.67, footBreadth: 81.92, ankleHeight: 56.04 },
      },
    },
  },
};
