import type { IAutoMovieHumanParameters } from "@automovie/interface";

/**
 * The woman of the `f1` capture subjects. The girths, the height of the notch, the stature, the inseam, the length of the foot
 * and the measures of the head were taken on her skin. So were the breadths and depths, each at the level of its girth, the breadth
 * of the chest just under the arms and the bust points where the breast stands farthest off the rib cage. Her share of fat follows
 * from her girths by the Navy's formula. The other lengths are those
 * that give the package's skeleton the lengths of her bones, and the height of the nape follows from them. Four measures were not taken and are
 * those of an average woman: the back from the neck to the waist, the side of the neck to the bust
 * point, and the opening and the sideways excursion of the jaw. The breadths of the bones cannot
 * be read on a skin. Her form was fitted with those that the girths of the same joints make likely.
 */
export const F1_PARAMETERS: IAutoMovieHumanParameters = {
  body: {
    anatomy: {
      sex: "female",
      stature: 1694.1,
      // The crotch stands 802.8 mm over the floor and the outer ankle, where an inseam ends, 72.7 mm.
      inseam: 730.1,
      // The front of her knee bends in at 460 and at 504 mm over the floor, the ends of the kneecap.
      midpatellaHeight: 482,
      acromialHeight: 1393.9,
      biacromialBreadth: 327.5,
      upperArmLength: 323.8,
      forearmLength: 228.5,
      suprasternaleHeight: 1410,
      backNeckToWaist: 367.32,
      sideNeckToBustPoint: 267.88,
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
      craniovertebralAngle: 51.6,
      ankleCircumference: 207.4,
      ballOfFootCircumference: 222.4,
      chestBreadth: 276.6, chestDepth: 211.6, bustPointWidth: 197,
      waistBreadth: 240.7, waistDepth: 177.3, hipBreadth: 360, buttockDepth: 233.5,
      bicristalBreadth: 276.89, elbowBreadth: 61.46, wristBreadth: 46.48, kneeBreadth: 89.61, bimalleolarBreadth: 66.15,
      bodyFatPercentage: 22.5,
    },
  },
  head: {
    length: 189.09, cephalicIndex: 84.72, circumference: 556.11, height: 220,
    faceHeight: 116.07, faceWidth: 141.28, mandibularWidth: 110.24, minimumFrontalWidth: 109.28,
    mouthOpening: 50.5, mandibularLaterotrusion: 10.3,
    glabellaAheadOfNasion: 2.4, glabellaAboveNasion: 19, subnasaleAheadOfGlabella: 7.7,
    pogonionAheadOfGlabella: -7.4, pogonionAboveMenton: 18.4,
    bitragionBreadth: 145, tragionNasionDepth: 120.94, tragionTopOfHead: 132.25,
    nasalBridgeLength: 47.55, exocanthionBelowNasion: 3.1, interpupillaryDistance: 62.2, corneaBehindNasion: 8.5,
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
        handLength: 170.9, palmLength: 102.76, handBreadth: 69.3, thumbLength: 51.2,
        indexFingerLength: 72.7, ringFingerLength: 72.4, littleFingerLength: 51.3,
      },
      right: {
        handLength: 170.9, palmLength: 102.76, handBreadth: 69.3, thumbLength: 51.2,
        indexFingerLength: 72.7, ringFingerLength: 72.4, littleFingerLength: 51.3,
      },
    },
    feet: {
      left: { footLength: 245.9, footBreadth: 89.66, ankleHeight: 72.7 },
      right: { footLength: 245.9, footBreadth: 89.66, ankleHeight: 72.7 },
    },
  },
};
