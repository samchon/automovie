import type {
  AutoMovieStagingUnit,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

/** Name a limit of a rig as what stands against a movement. */
export function limitOf(
  body: string,
  part: string,
  field: string,
  value: number,
  unit: AutoMovieStagingUnit,
): IAutoMovieStagingOpponentLimit {
  return { type: "limit", body, part, field, limit: { value, unit } };
}
