import type { ILaidEntry } from "./ILaidEntry";
import type { IRatio } from "./IRatio";
import { addTime } from "./addTime";
import { exactSeconds } from "./exactSeconds";
import { isTransitionCurve } from "./isTransitionCurve";
import { orderTime } from "./orderTime";
import { scaleTime } from "./scaleTime";
import { subtractTime } from "./subtractTime";

/**
 * Find which transitions the sources of an edit can fill, by the position of the
 * entry before each.
 *
 * A transition that cannot be drawn becomes a hard cut. One whose weights are no
 * weights keeps its overlap and takes the weights of its kind.
 *
 * @param fault Receives the position of the entry that declares it.
 */
export function admitTransitions(
  entries: readonly ILaidEntry[],
  fault: (at: number, value: unknown, reason: string, fix: string) => void,
): readonly ILaidEntry.IPlay["input"]["transition"][] {
  const admitted: ILaidEntry.IPlay["input"]["transition"][] = entries.map((
    entry,
    i,
  ) => {
    if (entry.type === "gap" || !entry.input.transition) return null;
    const { transition } = entry.input;
    const next: ILaidEntry | undefined = entries[i + 1];
    if (next?.type !== "play" || next.index !== entry.index + 1 || transition.inOffset < 0 || transition.outOffset < 0 ||
      transition.inOffset + transition.outOffset <= 0) {
      fault(entry.index, transition, "Invalid transition or missing next play. The plays are joined by a hard cut.",
        "Join consecutive plays with nonnegative handles of positive total length.");
      return null;
    }
    if (!transition.curve || isTransitionCurve(transition.curve))
      return transition;
    fault(entry.index, transition.curve, "Invalid weights over the overlap. The usual weights of this kind are taken.",
      "Give increasing keys from 0 to 1 whose two weights are nonnegative and add up to at most 1.");
    const { curve, ...plain } = transition;
    return plain;
  });
  /** Why a transition cannot be drawn beside the other admitted ones. */
  function lacking(i: number): readonly [reason: string, fix: string] | null {
    const transition: typeof admitted[number] = admitted[i]!;
    const [before, after]: readonly (ILaidEntry | undefined)[] = [
      entries[i],
      entries[i + 1],
    ];
    if (!transition || before?.type !== "play" || after?.type !== "play")
      return null;
    const lead: IRatio = exactSeconds(transition.inOffset);
    const trail: IRatio = exactSeconds(transition.outOffset);
    const rest: IRatio = subtractTime(
      subtractTime(before.source.end, before.source.start),
      before.limit,
    );
    if (
      orderTime(rest, scaleTime(trail, before.speed)) < 0n ||
      orderTime(after.offset, scaleTime(lead, after.speed)) < 0n
    )
      return ["The transition uses unavailable source time. The plays are joined by a hard cut.",
        "Leave enough source before and after the trim at this speed."];
    const first: IRatio = addTime(
      before.played,
      exactSeconds(admitted[i - 1]?.inOffset ?? 0),
    );
    const second: IRatio = addTime(
      after.played,
      exactSeconds(admitted[i + 1]?.outOffset ?? 0),
    );
    return orderTime(first, lead) > 0n && orderTime(second, trail) > 0n
      ? null
      : [
          "The blend consumes a whole active play. The plays are joined by a hard cut.",
          "Shorten the transition.",
        ];
  }
  // Each transition that goes takes its handles from its neighbours, so all are asked again.
  for (let i: number = 0; i < admitted.length;) {
    const lack: ReturnType<typeof lacking> = lacking(i);
    if (!lack) {
      ++i;
      continue;
    }
    fault(entries[i]!.index, admitted[i], ...lack);
    admitted[i] = null;
    i = Math.max(0, i - 1);
  }
  return admitted;
}
