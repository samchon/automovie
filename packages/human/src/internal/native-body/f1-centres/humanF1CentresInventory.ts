import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";
import type { AutoMovieHumanF1Centres } from "../f1/AutoMovieHumanF1Centres";
import { humanF1CentresDescribe } from "./humanF1CentresDescribe";

/**
 * Every path's centres, described, by family name.
 */
export function humanF1CentresInventory(): Record<string, AutoMovieHumanF1Centres.ICentre[]> {
  return Object.fromEntries(
    Object.entries(HUMAN_F1_PLACING_PATHS).map(
      (
        [family, names]: [string, string[]],
      ): [string, AutoMovieHumanF1Centres.ICentre[]] => [
        family,
        names.map(humanF1CentresDescribe),
      ],
    ),
  );
}
