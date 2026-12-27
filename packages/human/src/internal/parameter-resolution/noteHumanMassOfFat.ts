import type {
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { readHumanMassOfFat } from "../body-anatomy/body-fat/readHumanMassOfFat";
import { humanParameterError } from "./humanParameterError";

/** Name a share of fat that gives no positive mass at the age of the person, with both and the mass. */
export function noteHumanMassOfFat(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanError[] {
  const read: ReturnType<typeof readHumanMassOfFat> = readHumanMassOfFat(
    params,
  );
  if (read === null || read.mass > 0) return [];
  const fat: number = params.body.anatomy.bodyFatPercentage!;
  return [{
    ...humanParameterError(
      "measurement",
      "$.body.anatomy.bodyFatPercentage",
      "a share of fat that gives a positive mass at the age of the person",
      `A share of fat of ${fat} percent at ${read.age} years gives a mass of ${read.mass} kg. The measures are estimated without it.`,
      fat,
    ),
    severity: "warning",
  }];
}
