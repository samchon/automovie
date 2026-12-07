import type { ILeggedTableSlot } from "../leggedTable-operations/ILeggedTableSlot";
import type { ILeggedStridePeriods } from "./ILeggedStridePeriods";
import type { ILeggedStrideShift } from "./ILeggedStrideShift";

/**
 * The stride shift `σ` and each foot's new touchdown copy across a change:
 * the shift nearest zero within half a stride that keeps every foot's swing
 * across the change between the two gaits' steady swings, or else the one
 * that strays least from them. A change of lead alone keeps `σ` at 0, and a
 * change a cue times keeps the `forced` shift that ends the old stride at the
 * cue's start, choosing only the touchdown copies.
 */
export function shiftLeggedStride(
  from: readonly ILeggedTableSlot[],
  to: readonly ILeggedTableSlot[],
  changed: boolean,
  forced: number | undefined,
  periods: ILeggedStridePeriods,
): ILeggedStrideShift {
  // The swing across the change for a shift and a new touchdown copy,
  // seconds: from the old lift-off, `touchdown + duty` turns of the old
  // clock into the old stride, to the new touchdown, `touchdown` turns of
  // the new clock after the boundary at `1 + sigma` old turns.
  function swing(e: number, sigma: number, touchdown: number): number {
    return (
      touchdown * periods.to -
      (from[e]!.touchdown + from[e]!.duty - 1 - sigma) * periods.from
    );
  }
  // Each gait's steady swing, seconds: its stride less its stance.
  function steady(e: number): [number, number] {
    return [
      (1 - from[e]!.duty) * periods.from,
      (1 - to[e]!.duty) * periods.to,
    ];
  }
  function stray(e: number, sigma: number, touchdown: number): number {
    const [a, b]: [number, number] = steady(e);
    const value: number = swing(e, sigma, touchdown);
    return Math.max(0, Math.min(a, b) - value, value - Math.max(a, b));
  }
  function best(e: number, sigma: number): number {
    let chosen: number = to[e]!.touchdown;
    for (const whole of [-1, 1]) {
      const copy: number = to[e]!.touchdown + whole;
      const a: number = stray(e, sigma, copy);
      const b: number = stray(e, sigma, chosen);
      if (
        a < b ||
        (a === b &&
          Math.abs(copy - from[e]!.touchdown) <
            Math.abs(chosen - from[e]!.touchdown))
      )
        chosen = copy;
    }
    return chosen;
  }
  const candidates: number[] = [forced ?? 0];
  if (changed && forced === undefined)
    from.forEach((_: ILeggedTableSlot, e: number): void => {
      for (const whole of [-1, 0, 1]) {
        // The swing grows by one old period per turn of shift.
        const natural: number = swing(e, 0, to[e]!.touchdown + whole);
        for (const bound of steady(e)) {
          const sigma: number = (bound - natural) / periods.from;
          if (Math.abs(sigma) <= 0.5) candidates.push(sigma);
        }
      }
    });
  let sigma: number = 0;
  let worst: number = Infinity;
  for (const candidate of candidates) {
    const value: number = Math.max(
      ...from.map((_: ILeggedTableSlot, e: number): number =>
        stray(e, candidate, best(e, candidate)),
      ),
    );
    if (
      value < worst - 1e-12 ||
      (Math.abs(value - worst) <= 1e-12 &&
        Math.abs(candidate) < Math.abs(sigma))
    ) {
      worst = value;
      sigma = candidate;
    }
  }
  return {
    sigma,
    touchdowns: from.map((_: ILeggedTableSlot, e: number): number =>
      best(e, sigma),
    ),
  };
}
