import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { sayMoment } from "../moment-times/sayMoment";
import { saySeconds } from "../moment-times/saySeconds";
import { cutFinding } from "./cutFinding";

/**
 * One finding for each moment that lies outside the staging.
 *
 * A cycle with a member that is late has the begin of one more pass. It only measures the
 * share of that member in the last pass, so it may lie behind the end while nothing uses it.
 */
export function checkSeconds(
  { bodies, moments, statements }: Pick<IAutoMovieResolvedStaging, "bodies" | "moments" | "statements">,
  seconds: Float64Array,
  nearest: number,
): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  const [begin, end]: Float64Array = seconds;
  let used: Set<number> | undefined;
  const isUsed = (moment: number): boolean => {
    if (used === undefined) {
      used = new Set<number>();
      for (let i: number = 0; i < bodies.length; ++i) {
        const body = bodies[i]!;
        used.add(body.from);
        used.add(body.to);
      }
      for (let i: number = 0; i < statements.length; ++i) {
        const one = statements[i]!;
        used.add(one.from);
        used.add(one.to);
        for (let j: number = 0; j < one.cuts.length; ++j)
          used.add(one.cuts[j]!);
        for (let j: number = 0; j < one.moments.length; ++j)
          used.add(one.moments[j]!);
      }
    }
    return used.has(moment);
  };
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  for (let moment: number = 0; moment < moments.length; ++moment) {
    const second: number = seconds[moment]!;
    if (!(second < Infinity)) continue;
    if (
      !(
        begin - second >= nearest ||
        (second - end >= nearest &&
          (moments[moment]!.side !== "begin" || isUsed(moment)))
      )
    )
      continue;
    errors.push(
      cutFinding({
        kind: "conflict",
        value: second,
        expected: `A second from ${saySeconds(begin)} to ${saySeconds(end)}`,
        reason: `At ${saySeconds(second)} ${sayMoment(moments, moment)} lies outside the staging, which goes from ${saySeconds(begin)} to ${saySeconds(end)}. What holds there is played as far as the staging goes.`,
        fix: "Move the moment, or let the staging end later.",
      }),
    );
  }
  return errors;
}
