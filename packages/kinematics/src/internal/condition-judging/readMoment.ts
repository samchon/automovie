import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureReader } from "../motion-measuring/IMeasureReader";
import type { IPredicateLeaf } from "../motion-measuring/IPredicateLeaf";
import { listLeaves } from "../motion-measuring/listLeaves";
import { resolveMeasures } from "../motion-measuring/resolveMeasures";
import { sameAddress } from "../motion-measuring/sameAddress";
import { sameValue } from "../motion-measuring/sameValue";
import { answerMiss } from "./answerMiss";
import { prepareLeaf } from "./prepareLeaf";

/**
 * Tell which leaves of a choice are true because they made its moment.
 *
 * A choice is read from the left, so nothing that begins at its second is there yet. What
 * ended the wait for this second is the one exception: a leaf of an event at the same
 * second that is true from the right counts for the choice where both ask the same.
 *
 * @returns Whether a leaf of the asked statement is one of them. Nothing is, where the
 * statement does not belong to a choice.
 */
export function readMoment(
  context: IMeasureContext,
  asked: IAutoMovieResolvedStatement,
  readers: readonly IMeasureReader[],
  second: number,
): (leaf: IPredicateLeaf) => boolean {
  const { choices, statements } = context.staging;
  const { seconds } = context.schedule;
  if (
    !choices.some(({ when }) => when.some((one) => one !== null && sameAddress(one.address, asked.address)))
  )
    return () => false;
  const instant: IAutoMovieMotionInterval = { start: second, end: second };
  const made = statements
    .filter(({ from, statement }) => statement.type === "instant" && statement.at?.type === "event" && seconds[from] === second)
    .flatMap((event) => {
      const { predicate, readers: own } = resolveMeasures(event, seconds);
      return (predicate ? listLeaves(predicate) : [])
        .filter((leaf) => answerMiss(prepareLeaf(context, own, leaf, instant, "right").ask(instant)[0]!.miss) === true)
        .map((leaf) => ({ leaf, own }));
    });
  const names = (
    leaf: IPredicateLeaf,
    from: readonly IMeasureReader[],
  ): unknown =>
    leaf.type === "within"
      ? { stated: leaf.stated, holds: leaf.holds, reader: from[leaf.measure]! }
      : leaf;
  return (leaf) => made.some(({ leaf: one, own }) =>
    sameValue(names(one, own), names(leaf, readers)),
  );
}
