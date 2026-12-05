import type { IAutoMovieContactReceipt } from "@automovie/interface";

import type { IAutoMovieEnginePhysicalBinding } from "../../physics/IAutoMovieEnginePhysicalBinding";

/**
 * Prepare the keeping of a completed step's open receipts between settled
 * bodies, or between one and the floor, which the solver no longer measures:
 * each stays found and repeats its last sample at this step's seconds.
 */
export function preparePhysicalSettledHold(
  bound: Pick<IAutoMovieEnginePhysicalBinding, "ids" | "settled">,
): (
  active: readonly IAutoMovieContactReceipt[],
  found: IAutoMovieContactReceipt[],
  t: number,
) => void {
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
  ): void => {
    for (const receipt of active) {
      if (
        found.includes(receipt) ||
        !resting(receipt.a) ||
        !resting(receipt.b)
      )
        continue;
      found.push(receipt);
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
  };
}
