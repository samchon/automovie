import type { IAutoMovieScore } from "../../score/IAutoMovieScore";
import type { IScoreMeter } from "./IScoreMeter";

/**
 * Divide one bar of a meter into its beats, in whole counts.
 *
 * Written groups are the beats: 3+2/8 beats twice. Otherwise three counts make
 * one compound beat or each count is a simple beat. Without a choice a multiple
 * of three over an eighth or shorter is compound, as 6/8 and 15/8, and any other
 * numerator is simple. The meter does not decide it for a multiple of three from
 * six over a longer note, such as 6/4, so that one is marked.
 *
 * @param grouping The author's choice, or null.
 * @throws {Error} When `compound` is chosen for a numerator that is no multiple
 *   of three.
 */
export function partitionScoreBeats(
  numerator: number,
  denominator: number,
  groups: readonly number[] | null,
  grouping: ReturnType<NonNullable<IAutoMovieScore.IOptions["grouping"]>>,
): IScoreMeter {
  if (groups !== null)
    return { numerator, denominator, groups, beats: groups, ambiguous: false };
  const threes: boolean = numerator % 3 === 0;
  if (grouping === "compound" && !threes)
    throw new Error(
      `A meter of ${numerator}/${denominator} has no compound beats; ${numerator} is not a multiple of three.`,
    );
  const compound: boolean =
    grouping === null ? threes && denominator >= 8 : grouping === "compound";
  return {
    numerator,
    denominator,
    groups,
    beats: compound
      ? new Array<number>(numerator / 3).fill(3)
      : new Array<number>(numerator).fill(1),
    ambiguous:
      grouping === null && threes && numerator >= 6 && denominator < 8,
  };
}
