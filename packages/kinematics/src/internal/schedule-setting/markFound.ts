import type { IPassState } from "../leg-solving/IPassState";
import type { IAskedDuration } from "./IAskedDuration";
import { listFound } from "./listFound";

/**
 * Give the bounds of one round their place behind everything that was found before.
 *
 * A bound that takes the place of an earlier one of its kind between the same moments keeps the place of that
 * one, so asking for it again does not put it behind others.
 *
 * @param state What the rounds before have found.
 * @param stored The bounds that the new ones replace.
 */
export function markFound(
  state: Pick<IPassState, "durations" | "limits">,
  asked: readonly IAskedDuration[],
  stored: readonly IAskedDuration[] = [],
): readonly IAskedDuration[] {
  const next: number = (listFound(state).at(-1)?.found ?? 0) + 1;
  return asked.map((one): IAskedDuration => {
    const { from, to, limit } = one.bound;
    const before: IAskedDuration | undefined = stored.find(
      ({ bound }) => bound.from === from && bound.to === to && (bound.limit === null) === (limit === null),
    );
    return { ...one, found: before?.found ?? next };
  });
}
