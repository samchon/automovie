import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { F_AVERAGE_PARAMETERS } from "./F_AVERAGE_PARAMETERS";

/**
 * The woman of the `f1` capture subjects. The girths, the height of the notch, the stature, the inseam, the length of the foot
 * and the measures of the head were taken on her skin. The other lengths are those
 * that give the package's skeleton the lengths of her bones. The average woman
 * gives the measures that were not taken.
 */
export const F1_PARAMETERS: IAutoMovieHumanParameters = {
  ...F_AVERAGE_PARAMETERS,
  body: {
    anatomy: {
      ...F_AVERAGE_PARAMETERS.body.anatomy,
      stature: 1694.1,
      inseam: 802.8,
      cervicaleHeight: 1433.9,
      acromialHeight: 1393.9,
      biacromialBreadth: 327.5,
      upperArmLength: 323.8,
      forearmLength: 228.5,
      suprasternaleHeight: 1410,
      chestCircumference: 837.9,
      underbustCircumference: 746.7,
      waistCircumference: 672.2,
      hipCircumference: 987,
      neckBaseCircumference: 401.1,
      neckCircumference: 352.1,
      axillaryArmCircumference: 293.5,
      upperArmCircumference: 262.4,
      elbowCircumference: 226,
      forearmCircumference: 235.2,
      wristCircumference: 140.7,
      handCircumference: 181,
      thighCircumference: 603.7,
      lowerThighCircumference: 380.8,
      kneeCircumference: 347.5,
      calfCircumference: 346.1,
      ankleCircumference: 207.4,
      ballOfFootCircumference: 222.4,
    },
  },
  head: {
    ...F_AVERAGE_PARAMETERS.head,
    length: 189.09, cephalicIndex: 84.72, circumference: 556.11, height: 220,
    faceHeight: 116.07, faceWidth: 141.28, mandibularWidth: 110.24, minimumFrontalWidth: 109.28,
    glabellaAheadOfNasion: 2.4, glabellaAboveNasion: 19, subnasaleAheadOfGlabella: 7.7,
    pogonionAheadOfGlabella: -7.4, pogonionAboveMenton: 18.4,
    bitragionBreadth: 145, tragionNasionDepth: 120.94, tragionTopOfHead: 132.25,
    nasalBridgeLength: 47.55, exocanthionBelowNasion: 3.1, interpupillaryDistance: 62.2,
    upperFacialHeight: 75.8, upperLipHeight: 22.6, upperLipProtrusion: -0.41, lowerLipProtrusion: 3,
    face: {
      eyePair: {
        left: { palpebralFissureLength: 31.7, palpebralFissureHeight: 12.4 },
        right: { palpebralFissureLength: 31.7, palpebralFissureHeight: 12.4 },
      },
      intercanthalWidth: 33.2,
      nose: { width: 37.4, height: 55.8, protrusion: 17.4 },
      mouth: { width: 52.6, upperVermilionHeight: 11.9, lowerVermilionHeight: 12.4 },
    },
    earPair: {
      left: { length: 60.1, breadth: 27.5, protrusion: 21 },
      right: { length: 60.1, breadth: 27.5, protrusion: 21 },
    },
  },
  extremities: {
    hands: {
      left: {
        handLength: 170.9, palmLength: 108.31, handBreadth: 69.3, thumbLength: 51.2,
        indexFingerLength: 72.7, ringFingerLength: 72.4, littleFingerLength: 51.3,
      },
      right: {
        handLength: 170.9, palmLength: 108.31, handBreadth: 69.3, thumbLength: 51.2,
        indexFingerLength: 72.7, ringFingerLength: 72.4, littleFingerLength: 51.3,
      },
    },
    feet: {
      left: { footLength: 245.9, footBreadth: 89.66, ankleHeight: 72.7 },
      right: { footLength: 245.9, footBreadth: 89.66, ankleHeight: 72.7 },
    },
  },
};
