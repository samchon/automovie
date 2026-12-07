import type { AutoMovieHumanF1Centres } from "../../../generation/AutoMovieHumanF1Centres";
import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";
import { humanF1CentresDescribe } from "./humanF1CentresDescribe";


/**
 * Every path's centres, described, by family name.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Reads the placing table's paths, the one list of what each family is lofted about.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One `describe` per centre.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No family is skipped: cutters and ear parts are listed with the body.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the table.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure listing coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns fresh records.
 */
export function humanF1CentresInventory(): Record<string, AutoMovieHumanF1Centres.ICentre[]> {
  return Object.fromEntries(
    Object.entries(HUMAN_F1_PLACING_PATHS).map(
      ([family, names]: [string, string[]]): [string, AutoMovieHumanF1Centres.ICentre[]] => [
        family,
        names.map(humanF1CentresDescribe),
      ],
    ),
  );
}
