import type { IAutoMovieGarmentWearerAngle } from "@automovie/interface";

/** Read the signed slope between two named wearer joint centres. */
export function declareWearerAngle(
  from: string,
  to: string,
  run: IAutoMovieGarmentWearerAngle["run"],
  rise: IAutoMovieGarmentWearerAngle["rise"],
): IAutoMovieGarmentWearerAngle {
  return { type: "wearerAngle", from, to, run, rise };
}
