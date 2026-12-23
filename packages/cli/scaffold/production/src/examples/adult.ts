import type {
  AutoMovieHumanSex,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

/**
 * A person from their sex, age, height and mass.
 *
 * The survey models of the Human package estimate the other measures of the
 * body. A measure you know goes into `anatomy` and replaces its estimate.
 *
 * @param id The person's name, unique in the production.
 * @param person Who they are, such as {@link adult.WOMAN}.
 */
export function adult(id: string, person: adult.IPerson): IAutoMovieHumanInput {
  const { sex, ageYears, stature, massKg } = person;
  return {
    type: "human",
    id,
    // @todo The compiler has no build step that writes the position of a
    // declaration. Once it has one, no example states a position.
    location: { file: "src/examples/adult.ts", line: 16, column: 1 },
    massKg,
    prior: { type: "mass", ageYears, massKg },
    parameters: { body: { anatomy: { sex, stature } }, ...DETAILS[sex] },
  };
}

export namespace adult {
  /** What tells one person's body from another's. */
  export interface IPerson {
    readonly sex: AutoMovieHumanSex;

    /** Completed years, inside the surveys' 18 to 48. */
    readonly ageYears: number;

    /** Standing height in millimetres. */
    readonly stature: number;

    readonly massKg: number;
  }

  /**
   * The average woman and the average man of the 1988 anthropometric survey of
   * the United States Army (Gordon et al. 1989, NATICK/TR-89/044).
   */
  export const WOMAN: IPerson = {
    sex: "female",
    ageYears: 26,
    stature: 1629.4,
    massKg: 62,
  };
  export const MAN: IPerson = {
    sex: "male",
    ageYears: 27,
    stature: 1755.8,
    massKg: 78.5,
  };
}

/**
 * The average head, hands and feet of each sex in millimetres.
 *
 * The same survey gives the size of the head, the ear, the hand and the foot,
 * and its successor of 2012 the palm. The face comes from the 3D Facial Norms
 * database, the height of the eye opening from Gao 2025, the breadth of the ear
 * from Cho et al. 2025, and the range of the jaw from Verkouteren et al. 2022.
 *
 * @todo The Human package estimates the body alone from sex, age, height and
 *   mass. Once it estimates the head, the hands and the feet too, this table
 *   goes.
 */
const DETAILS: Record<
  AutoMovieHumanSex,
  Pick<IAutoMovieHumanParameters, "head" | "extremities">
> = {
  female: {
    head: {
      length: 187.2,
      cephalicIndex: 77.2,
      circumference: 546.2,
      height: 223.9,
      faceHeight: 118.6,
      faceWidth: 131.3,
      mandibularWidth: 97,
      minimumFrontalWidth: 105.5,
      mouthOpening: 50.5,
      mandibularLaterotrusion: 10.3,
      face: {
        eyePair: pair({
          palpebralFissureLength: 27.8,
          palpebralFissureHeight: 11.6,
        }),
        intercanthalWidth: 31.3,
        nose: { width: 32.6, height: 54.7, protrusion: 20.2 },
        mouth: {
          width: 48.1,
          upperVermilionHeight: 7.4,
          lowerVermilionHeight: 8.5,
        },
      },
      earPair: pair({ length: 59.8, breadth: 27.4, protrusion: 21.8 }),
    },
    extremities: {
      hands: pair({
        handLength: 180.5,
        palmLength: 108.3,
        handBreadth: 79.4,
        thumbLength: 63.3,
      }),
      feet: pair({ footLength: 244.4, footBreadth: 89.7, ankleHeight: 60.6 }),
    },
  },
  male: {
    head: {
      length: 197.1,
      cephalicIndex: 77,
      circumference: 567.6,
      height: 239.2,
      faceHeight: 127.2,
      faceWidth: 140.4,
      mandibularWidth: 104.5,
      minimumFrontalWidth: 111.4,
      mouthOpening: 55.3,
      mandibularLaterotrusion: 10.4,
      face: {
        eyePair: pair({
          palpebralFissureLength: 28.8,
          palpebralFissureHeight: 11.6,
        }),
        intercanthalWidth: 32.7,
        nose: { width: 36.1, height: 56.6, protrusion: 21 },
        mouth: {
          width: 50.9,
          upperVermilionHeight: 7.5,
          lowerVermilionHeight: 8.7,
        },
      },
      earPair: pair({ length: 64.7, breadth: 29.1, protrusion: 24.2 }),
    },
    extremities: {
      hands: pair({
        handLength: 193.8,
        palmLength: 116.8,
        handBreadth: 90.4,
        thumbLength: 69.6,
      }),
      feet: pair({ footLength: 269.7, footBreadth: 100.6, ankleHeight: 67.1 }),
    },
  },
};

/** One measure for both sides. */
function pair<T>(side: T): { left: T; right: T } {
  return { left: side, right: side };
}
