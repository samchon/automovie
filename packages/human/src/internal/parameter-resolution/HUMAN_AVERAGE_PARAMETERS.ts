import type { IAutoMovieHumanParameters } from "@automovie/interface";

/**
 * The average woman and the average man of the ANSUR 1988 survey, rounded to a
 * hundredth. They stand in for a required measure that cannot be read.
 *
 * The numbers were calculated once. Body, hands, feet, head length, breadth and
 * girth and the ears are the means of the survey for the given stature and mass
 * under a joint normal distribution of its measures. Other measures of the face are
 * published means, scaled by the breadth or the height of the face. The fat share
 * follows from the body mass index (Deurenberg et al. 1991).
 */
export const HUMAN_AVERAGE_PARAMETERS: Readonly<Record<"female" | "male", IAutoMovieHumanParameters>> = {
  female: {
    body: {
      anatomy: {
        sex: "female",
        bodyFatPercentage: 28.63,
        inseam: 710.76,
        stature: 1629.37,
        biacromialBreadth: 362.58,
        chestCircumference: 906.66,
        bustPointWidth: 184.76,
        underbustCircumference: 769.35,
        backNeckToWaist: 367.32,
        sideNeckToBustPoint: 267.88,
        waistCircumference: 725.09,
        hipCircumference: 966.49,
        neckBaseCircumference: 346.1,
        neckCircumference: 315.62,
        upperArmLength: 311.87,
        forearmLength: 243.44,
        elbowCircumference: 238.2,
        wristCircumference: 151.2,
        thighCircumference: 579.95,
        kneeCircumference: 365.03,
        calfCircumference: 352.25,
        handCircumference: 186.13,
        upperArmCircumference: 268.79,
        forearmCircumference: 238.42,
      },
    },
    head: {
      length: 187.21,
      cephalicIndex: 77.15,
      circumference: 546.2,
      height: 223.89,
      faceHeight: 118.59,
      faceWidth: 131.28,
      mandibularWidth: 96.99,
      minimumFrontalWidth: 105.49,
      mouthOpening: 50.5,
      mandibularLaterotrusion: 10.3,
      face: {
        eyePair: {
          left: { palpebralFissureLength: 27.8, palpebralFissureHeight: 11.63 },
          right: { palpebralFissureLength: 27.8, palpebralFissureHeight: 11.63 },
        },
        intercanthalWidth: 31.3,
        nose: { width: 32.6, height: 54.7, protrusion: 20.2 },
        mouth: {
          width: 48.09,
          upperVermilionHeight: 7.4,
          lowerVermilionHeight: 8.5,
        },
      },
      earPair: {
        left: { length: 59.76, breadth: 27.4, protrusion: 21.82 },
        right: { length: 59.76, breadth: 27.4, protrusion: 21.82 },
      },
    },
    extremities: {
      hands: {
        left: {
          handLength: 180.45,
          palmLength: 108.31,
          handBreadth: 79.4,
          thumbLength: 63.34,
        },
        right: {
          handLength: 180.45,
          palmLength: 108.31,
          handBreadth: 79.4,
          thumbLength: 63.34,
        },
      },
      feet: {
        left: { footLength: 244.36, footBreadth: 89.66, ankleHeight: 60.62 },
        right: { footLength: 244.36, footBreadth: 89.66, ankleHeight: 60.62 },
      },
    },
  },
  male: {
    body: {
      anatomy: {
        sex: "male",
        bodyFatPercentage: 20.56,
        inseam: 770.21,
        stature: 1755.81,
        biacromialBreadth: 396.9,
        chestCircumference: 990.59,
        bustPointWidth: 215.73,
        underbustCircumference: 925.39,
        backNeckToWaist: 412,
        sideNeckToBustPoint: 272.28,
        waistCircumference: 839.06,
        hipCircumference: 982.95,
        neckBaseCircumference: 408.2,
        neckCircumference: 379.39,
        upperArmLength: 340.79,
        forearmLength: 269.84,
        elbowCircumference: 276.93,
        wristCircumference: 174.15,
        thighCircumference: 595.93,
        kneeCircumference: 386.14,
        calfCircumference: 377.8,
        handCircumference: 213.74,
        upperArmCircumference: 317.1,
        forearmCircumference: 286.88,
      },
    },
    head: {
      length: 197.09,
      cephalicIndex: 76.95,
      circumference: 567.58,
      height: 239.18,
      faceHeight: 127.19,
      faceWidth: 140.44,
      mandibularWidth: 104.48,
      minimumFrontalWidth: 111.37,
      mouthOpening: 55.3,
      mandibularLaterotrusion: 10.4,
      face: {
        eyePair: {
          left: { palpebralFissureLength: 28.79, palpebralFissureHeight: 11.61 },
          right: {
            palpebralFissureLength: 28.79,
            palpebralFissureHeight: 11.61,
          },
        },
        intercanthalWidth: 32.69,
        nose: { width: 36.09, height: 56.59, protrusion: 21 },
        mouth: {
          width: 50.89,
          upperVermilionHeight: 7.5,
          lowerVermilionHeight: 8.7,
        },
      },
      earPair: {
        left: { length: 64.66, breadth: 29.05, protrusion: 24.2 },
        right: { length: 64.66, breadth: 29.05, protrusion: 24.2 },
      },
    },
    extremities: {
      hands: {
        left: {
          handLength: 193.76,
          palmLength: 116.78,
          handBreadth: 90.41,
          thumbLength: 69.56,
        },
        right: {
          handLength: 193.76,
          palmLength: 116.78,
          handBreadth: 90.41,
          thumbLength: 69.56,
        },
      },
      feet: {
        left: { footLength: 269.65, footBreadth: 100.59, ankleHeight: 67.06 },
        right: { footLength: 269.65, footBreadth: 100.59, ankleHeight: 67.06 },
      },
    },
  },
};
