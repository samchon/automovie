import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanInput,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { humanMassFromBmi } from "../measure-estimate/humanMassFromBmi";
import { humanFinding } from "./humanFinding";

/**
 * Weight of a person in kilograms, or `null` where nothing gives one. A stated
 * weight counts before a prior. An index of body mass needs the stature.
 *
 * @param stature Metres.
 */
export function humanCarrierTotal(
  massKg: number | undefined,
  prior: IAutoMovieHumanInput["prior"],
  stature: number | undefined,
): {
  readonly total: number | null;
  readonly warnings: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
} {
  const known = (mass: number | undefined): mass is number => mass !== undefined &&
    mass > 0 &&
    mass < Infinity;
  const guess: number | undefined = prior?.type === "bmi"
    ? stature === undefined
      ? undefined
      : humanMassFromBmi(prior.bmi, stature * 1000)
    : prior?.massKg;
  const estimate: number | null = known(guess) ? guess : null;
  const warn = (reason: string): ReturnType<typeof humanFinding> => ({
    ...humanFinding("human.segments", "range", ["massKg"], "one positive weight in kilograms", reason, massKg),
    severity: "warning",
  });
  if (massKg !== undefined && !known(massKg)) return {
    total: estimate,
    warnings: [warn(`Nobody weighs ${massKg} kg. ${estimate === null ? "The weight stays unknown." : `The prior gives ${estimate} kg.`}`)],
  };
  if (massKg === undefined) return { total: estimate, warnings: [] };
  return {
    total: massKg,
    warnings: estimate === null || estimate === massKg
      ? []
      : [
          warn(
            `The prior gives ${estimate} kg. The stated weight of ${massKg} kg counts.`,
          ),
        ],
  };
}
