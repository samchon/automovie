import type {
  IAutoMovieHumanDentition,
  IAutoMovieHumanError,
} from "@automovie/interface";

import { humanParameterError } from "./humanParameterError";

const PREMOLARS: readonly (keyof IAutoMovieHumanDentition.IQuadrant)[] = [
  "firstPremolar",
  "secondPremolar",
];

/**
 * Report premolar crown overrides or missing-tooth entries stated alongside a
 * deciduous dentition, which carries no premolars.
 *
 * @returns Contradicting field pairs in group declaration order so mending
 *   retains `set: "deciduous"` and drops the conflicting premolar group/list.
 */
export function humanDentitionParameterConstraints(
  dentition: Partial<IAutoMovieHumanDentition>,
  path: string,
  errors: IAutoMovieHumanError[],
): readonly (readonly (keyof IAutoMovieHumanDentition)[])[] {
  if (dentition.set !== "deciduous") return [];
  const contradictions: (keyof IAutoMovieHumanDentition)[][] = [];
  const checkQuadrant = (
    topKey: "upper" | "lower" | "left" | "right",
    quadPath: string,
    quadrant: IAutoMovieHumanDentition.IQuadrant | undefined,
  ): void => {
    if (quadrant === undefined) return;
    let conflicted: boolean = false;
    for (const tooth of PREMOLARS) {
      if (quadrant[tooth] === undefined) continue;
      conflicted = true;
      errors.push(
        humanParameterError(
          "constraint",
          `${path}.${quadPath}.${tooth}`,
          "an omitted premolar on a deciduous dentition",
          `A deciduous dentition has no ${tooth}, so this crown override cannot apply.`,
        ),
      );
    }
    if (conflicted) contradictions.push(["set", topKey]);
  };
  checkQuadrant("upper", "upper", dentition.upper);
  checkQuadrant("lower", "lower", dentition.lower);
  checkQuadrant("left", "left.upper", dentition.left?.upper);
  checkQuadrant("left", "left.lower", dentition.left?.lower);
  checkQuadrant("right", "right.upper", dentition.right?.upper);
  checkQuadrant("right", "right.lower", dentition.right?.lower);
  if (dentition.missing !== undefined) {
    let conflicted: boolean = false;
    dentition.missing.forEach((entry: string, index: number): void => {
      if (!PREMOLARS.some((tooth) => entry.endsWith(`.${tooth}`))) return;
      conflicted = true;
      errors.push(
        humanParameterError(
          "constraint",
          `${path}.missing[${index}]`,
          "a tooth of the deciduous dentition",
          `A deciduous dentition has no ${entry}, so this missing-tooth entry cannot apply.`,
        ),
      );
    });
    if (conflicted) contradictions.push(["set", "missing"]);
  }
  return contradictions;
}
