import type { IAutoMovieHumanInput } from "@automovie/interface";

/** A person of 75 kg with equal sides, measured in round millimetres. */
export function createAdult(id: string, location: IAutoMovieHumanInput["location"]): IAutoMovieHumanInput {
  const eye = { palpebralFissureLength: 29, palpebralFissureHeight: 12 };
  const ear = { length: 65, breadth: 29, protrusion: 24 };
  const hand = { handLength: 194, palmLength: 117, handBreadth: 90, thumbLength: 70 };
  const foot = { footLength: 270, footBreadth: 100, ankleHeight: 67 };
  return {
    type: "human", id, location, massKg: 75,
    parameters: {
      body: { anatomy: {
        sex: "male", bodyFatPercentage: 20, inseam: 770, stature: 1755, biacromialBreadth: 397,
        chestCircumference: 990, bustPointWidth: 216, underbustCircumference: 925, backNeckToWaist: 412,
        sideNeckToBustPoint: 272, waistCircumference: 840, hipCircumference: 983, neckBaseCircumference: 408,
        neckCircumference: 380, upperArmLength: 340, forearmLength: 270, elbowCircumference: 277,
        wristCircumference: 174, thighCircumference: 596, kneeCircumference: 386, calfCircumference: 378,
        handCircumference: 214, upperArmCircumference: 317, forearmCircumference: 287,
      } },
      head: {
        length: 197, cephalicIndex: 77, circumference: 568, height: 239, faceHeight: 127, faceWidth: 140,
        mandibularWidth: 104, minimumFrontalWidth: 111, mouthOpening: 55, mandibularLaterotrusion: 10,
        face: {
          eyePair: { left: eye, right: eye }, intercanthalWidth: 33,
          nose: { width: 36, height: 57, protrusion: 21 },
          mouth: { width: 51, upperVermilionHeight: 7.5, lowerVermilionHeight: 8.7 },
        },
        earPair: { left: ear, right: ear },
      },
      extremities: { hands: { left: hand, right: hand }, feet: { left: foot, right: foot } },
    },
  };
}
