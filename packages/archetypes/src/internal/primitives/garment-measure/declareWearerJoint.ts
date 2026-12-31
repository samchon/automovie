import type { IAutoMovieGarmentWearerJoint } from "@automovie/interface";

/** Read one coordinate of a named wearer joint centre. */
export function declareWearerJoint(
  joint: string,
  axis: IAutoMovieGarmentWearerJoint["axis"],
): IAutoMovieGarmentWearerJoint {
  return { type: "wearerJoint", joint, axis };
}
