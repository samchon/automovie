import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedParted,
  IAutoMovieStagedPlacement,
} from "@automovie/interface";

const NONE: readonly IAutoMovieStagedParted[] = [];

/**
 * The links of a body that are off while one of its placements lasts. A placement begins
 * wherever one comes off, so each is off all that time.
 */
export function partedDuring(
  { parted }: Pick<IAutoMovieStagedBody, "parted">,
  { interval: { start } }: Pick<IAutoMovieStagedPlacement, "interval">,
): readonly IAutoMovieStagedParted[] {
  return parted?.filter(({ interval }) => interval.start <= start) ?? NONE;
}
