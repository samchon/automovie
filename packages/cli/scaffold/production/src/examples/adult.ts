import type { IAutoMovieHumanInput } from "@automovie/interface";

/**
 * An average man of the 1988 United States Army survey.
 *
 * Body lengths and circumferences are millimetres, and mass is kilograms.
 *
 * @param id The person's name, unique in the production.
 */
export function adult(id: string): IAutoMovieHumanInput {
  const eye = { palpebralFissureLength: 28.8, palpebralFissureHeight: 8.3 };
  const ear = { length: 64.7, breadth: 30.8, protrusion: 24.2 };
  const hand = {
    handLength: 193.8,
    palmLength: 116.8,
    handBreadth: 90.4,
    thumbLength: 58.7,
  };
  const foot = { footLength: 269.7, footBreadth: 100.6, ankleHeight: 67.1 };
  return {
    type: "human",
    id,
    location: { file: "src/examples/adult.ts", line: 20, column: 3 },
    massKg: 78.4,
    parameters: {
      body: {
        anatomy: {
          sex: "male",
          bodyFatPercentage: 20.6,
          stature: 1755.8,
          chestCircumference: 990.6,
          bustPointWidth: 215.7,
          underbustCircumference: 925.4,
          sideNeckToBustPoint: 272.3,
          waistCircumference: 839.1,
          hipCircumference: 983,
          neckBaseCircumference: 408.2,
          neckCircumference: 379.4,
          upperArmLength: 340.8,
          forearmLength: 269.8,
          elbowCircumference: 276.9,
          wristCircumference: 174.2,
          thighCircumference: 595.9,
          kneeCircumference: 386.1,
          calfCircumference: 377.8,
          handCircumference: 213.7,
          backNeckToWaist: 402.8,
          acrossBackShoulderWidth: 419.9,
          highHipCircumference: 882.4,
          upperArmCircumference: 340.3,
          forearmCircumference: 279.3,
          inseam: 739,
        },
      },
      head: {
        length: 197.1,
        cephalicIndex: 76.9,
        circumference: 567.6,
        height: 227.2,
        faceHeight: 127.2,
        faceWidth: 140.4,
        mandibularWidth: 104.5,
        minimumFrontalWidth: 111.4,
        mouthOpening: 54,
        mandibularLaterotrusion: 11,
        face: {
          eyePair: { left: eye, right: eye },
          intercanthalWidth: 32.7,
          nose: { width: 36.1, height: 56.6, protrusion: 21 },
          mouth: {
            width: 50.9,
            upperVermilionHeight: 7.5,
            lowerVermilionHeight: 8.7,
          },
        },
        earPair: { left: ear, right: ear },
      },
      extremities: {
        hands: { left: hand, right: hand },
        feet: { left: foot, right: foot },
      },
    },
  };
}
