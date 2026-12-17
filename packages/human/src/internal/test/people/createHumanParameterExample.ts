import type { IAutoMovieHumanParameters } from "@automovie/interface";

/** An asymmetric synthetic person with no inherited measurements. */
export function createHumanParameterExample(): IAutoMovieHumanParameters {
  return {
    body: { anatomy: { stature: 1800 } },
    head: {
      length: 185,
      cephalicIndex: 80,
      circumference: 550,
      height: 220,
      faceHeight: 115,
      faceWidth: 135,
      mandibularWidth: 100,
      minimumFrontalWidth: 105,
      mouthOpening: 50,
      mandibularLaterotrusion: 9,
      face: {
        eyePair: {
          left: { palpebralFissureLength: 29, palpebralFissureHeight: 10 },
          right: { palpebralFissureLength: 31, palpebralFissureHeight: 11 },
        },
        intercanthalWidth: 34,
        nose: { width: 34, height: 50, protrusion: 19 },
        mouth: { width: 49, upperVermilionHeight: 7, lowerVermilionHeight: 10 },
      },
      earPair: {
        left: { length: 62, breadth: 28, protrusion: 18 },
        right: { length: 61, breadth: 30, protrusion: 17 },
      },
    },
  };
}
