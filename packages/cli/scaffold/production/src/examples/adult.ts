import type {
  AutoMovieHumanSex,
  IAutoMovieHumanInput,
} from "@automovie/interface";

/**
 * A person from their sex, age, height and mass.
 *
 * The Human package estimates every other measure of the body, the head, the
 * hands and the feet from these. A measure you know goes into `parameters` and
 * replaces its estimate.
 *
 * @param id The person's name, unique in the production.
 * @param person Who they are, such as {@link WOMAN}.
 */
export function adult(id: string, person: IAdult): IAutoMovieHumanInput {
  const { sex, ageYears, stature, massKg } = person;
  return {
    type: "human",
    id,
    massKg,
    prior: { type: "mass", ageYears, massKg },
    parameters: { body: { anatomy: { sex, stature } } },
  };
}

/** What tells one person's body from another's. */
export interface IAdult {
  readonly sex: AutoMovieHumanSex;

  /** Completed years, inside the surveys' 18 to 48. */
  readonly ageYears: number;

  /** Standing height in millimetres. */
  readonly stature: number;

  readonly massKg: number;
}

/**
 * The average woman of the 1988 anthropometric survey of the United States Army
 * (Gordon et al. 1989, NATICK/TR-89/044).
 */
export const WOMAN: IAdult = {
  sex: "female",
  ageYears: 26,
  stature: 1629.4,
  massKg: 62,
};

/** The average man of the same survey. */
export const MAN: IAdult = {
  sex: "male",
  ageYears: 27,
  stature: 1755.8,
  massKg: 78.5,
};
