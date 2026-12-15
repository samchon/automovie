import type { IAutoMovieContactReceipt } from "@automovie/interface";

import type { IAutoMovieCorePhysicalBinding } from "../../physics/constraint/IAutoMovieCorePhysicalBinding";

/**
 * Prepare the keeping of a completed step's open receipts between settled
 * bodies, or between one and the floor, which the solver no longer measures:
 * each stays found and repeats its last sample at this step's seconds.
 *
 * The step's found receipts are indexed once by identity, and the index grows
 * with each receipt kept, so the caller prunes the open receipts against the
 * same index instead of scanning the found list per receipt, as Box2D checks
 * a pair's prior membership in its pair set apart from the ordered pair list
 * (`b2ContainsHashedKey(&bp->pairSet, ...)`, `src/broad_phase.c:167`, box2d
 * 4f5245d, MIT). The key is the receipt itself, as successive receipts can
 * share their bodies' and shapes' names. `found` keeps its order.
 *
 * Per step: one index entry per found receipt and one lookup per open one.
 */
export function preparePhysicalSettledHold(
  bound: Pick<IAutoMovieCorePhysicalBinding, "ids" | "settled">,
): (
  active: readonly IAutoMovieContactReceipt[],
  found: IAutoMovieContactReceipt[],
  t: number,
) => ReadonlySet<IAutoMovieContactReceipt> {
  const bodies: Map<string, number> = new Map();
  for (const [place, id] of bound.ids.entries())
    if (!bodies.has(id)) bodies.set(id, place);
  function resting(side: IAutoMovieContactReceipt["a"]): boolean {
    return (
      side.body === "floor" ||
      bound.settled[bodies.get(side.body) ?? -1] !== undefined
    );
  }
  return (
    active: readonly IAutoMovieContactReceipt[],
    found: IAutoMovieContactReceipt[],
    t: number,
  ): ReadonlySet<IAutoMovieContactReceipt> => {
    const members: Set<IAutoMovieContactReceipt> = new Set(found);
    for (const receipt of active) {
      if (
        members.has(receipt) ||
        !resting(receipt.a) ||
        !resting(receipt.b)
      )
        continue;
      found.push(receipt);
      members.add(receipt);
      receipt.end = t;
      // A geometric receipt measures no samples to repeat.
      const last:
        | NonNullable<IAutoMovieContactReceipt["samples"]>[number]
        | undefined = receipt.samples?.at(-1);
      if (last === undefined) continue;
      receipt.impulse = (receipt.impulse ?? 0) + last.impulse;
      receipt.samples!.push({
        ...structuredClone(last),
        start: t,
        end: t + (last.end - last.start),
      });
    }
    return members;
  };
}
