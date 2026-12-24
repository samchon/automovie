import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { sayAddress } from "../moment-times/sayAddress";
import { saySeconds } from "../moment-times/saySeconds";
import { bearingBody } from "./bearingBody";
import { cutFinding } from "./cutFinding";

/** Part by which a sum of shares may pass 1 through the rounding of its numbers. */
const SUM_ROUNDING = 1e-9;

/**
 * One finding for each group of relations whose stated shares of one body are more than
 * the whole.
 *
 * A group that goes on over several phases is named once, at its first second.
 */
export function checkLoads(
  { bodies, statements }: IAutoMovieResolvedStaging,
  phases: readonly IAutoMovieResolvedPhase[],
): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const told: Set<string> = new Set();
  for (const { interval, relations } of phases) {
    const sums: Map<number, { readonly share: number; readonly of: readonly number[] }> = new Map();
    for (const index of relations) {
      const { statement } = statements[index];
      if (statement.type !== "relation" || statement.load?.type !== "share" || typeof statement.load.share !== "number") continue;
      const body: number = bearingBody(statements[index], bodies);
      const { share, of } = sums.get(body) ?? { share: 0, of: [] };
      sums.set(body, { share: share + statement.load.share, of: [...of, index] });
    }
    for (const [body, { share, of }] of sums) {
      const key: string = `${body}:${of.join()}`;
      if (body < 0 || share <= 1 + SUM_ROUNDING || told.has(key)) continue;
      told.add(key);
      errors.push(cutFinding({
        kind: "conflict",
        value: share,
        expected: "Shares of one load that are 1 together at most",
        reason: `From ${saySeconds(interval.start)} on ${of.map((index: number): string => sayAddress(statements[index].address)).join(", ")} bear ${Number(share.toPrecision(6))} of the load of body "${bodies[body].id}" together.`,
        fix: "State smaller shares, or name the body that bears as the first frame of its relation.",
      }));
    }
  }
  return errors;
}
