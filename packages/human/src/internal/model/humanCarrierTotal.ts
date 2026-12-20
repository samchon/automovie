import type { IAutoMovieHumanInput, IAutoMovieResult } from "@automovie/interface";

import { humanFinding } from "./humanFinding";

/** The independent mass required before assigning any carrier inertia. */
export function humanCarrierTotal(
  massKg: number | undefined,
  prior: IAutoMovieHumanInput["prior"],
): IAutoMovieResult<number, ReturnType<typeof humanFinding>, null> {
  const total: number | undefined = massKg ?? (prior?.type === "mass" ? prior.massKg : undefined);
  if (prior?.type === "bmi" || total === undefined || !(total > 0 && Number.isFinite(total)) ||
      (prior && prior.massKg !== total))
    return { success: false, value: null, errors: [humanFinding("human.humanSegments", "unsupported", ["massKg"],
      "an independent measured total in kilograms", "Missing, invalid or conflicting body mass.")] };
  return { success: true, value: total };
}
