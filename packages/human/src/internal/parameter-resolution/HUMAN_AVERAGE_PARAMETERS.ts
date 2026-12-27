import type {
  AutoMovieHumanSex,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { createHumanPerson } from "../measure-estimate/createHumanPerson";

/**
 * The average woman and the average man: a person of whom nothing but the sex is known.
 * Every measure is the mean of `HUMAN_MEASURE_TABLE` or of `HUMAN_HEAD_ANATOMY_FACE`. They
 * stand in for a required measure that cannot be read.
 */
export const HUMAN_AVERAGE_PARAMETERS: Readonly<Record<AutoMovieHumanSex, IAutoMovieHumanParameters>> = {
  female: createHumanPerson({ sex: "female" }).parameters,
  male: createHumanPerson({ sex: "male" }).parameters,
};
