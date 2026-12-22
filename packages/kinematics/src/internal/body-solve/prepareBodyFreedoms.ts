import { AutoMovieGeometryBodySolveOperations as Solve } from "@automovie/geometry";

import type { BodyChoices } from "./BodyChoices";
import { BodyRow } from "./BodyRow";
import type { IBodyDemand } from "./IBodyDemand";
import type { IBodyFreedom } from "./IBodyFreedom";
import type { IBodySource } from "./IBodySource";

/**
 * Prepare what the holds of a performance leave free, one block of variables for
 * each freedom.
 *
 * All instants of a hold read the same block, so a hand turns where it takes hold
 * and does not slip afterwards. Holds that have nothing to do with each other
 * share no block, so they can be solved apart.
 *
 * @param demands What the instants ask. Every hold begins at one of them.
 */
export function prepareBodyFreedoms(demands: Iterable<IBodyDemand>) {
  const motions = new Map<string, readonly IBodyFreedom.IMotion[]>();
  for (const { holds } of demands) for (const { terms } of holds) for (const free of [...terms.free, ...terms.on?.grip ?? []])
    if (!motions.has(free.id)) motions.set(free.id, free.motions);
  /** The values taken last. Every hold is read at them. */
  const choices: BodyChoices = new Map([...motions].map(([id, own]) => [id, new Float64Array(own.length)]));

  /** Take the values that a point holds for a freedom from one of its variables on. */
  function take(id: string, point: Float64Array, at: number): void {
    const values: Float64Array = choices.get(id)!;
    values.set(point.subarray(at, at + values.length));
  }
  /** The rows that keep every motion of a freedom within its range, over the block that begins at a variable. */
  function rows(id: string, at: number) {
    const own: readonly IBodyFreedom.IMotion[] = motions.get(id)!;
    const values: Float64Array = choices.get(id)!;
    const count: number = own.length;
    const bounds: Float64Array = new Float64Array(2 * count);
    const slopes: Float64Array = new Float64Array(2 * count * count);
    const units: number[] = own.map(({ least, most }) => (most - least) / 2);
    const scales: number[] = own.map(({ type }) => type === "turn" ? BodyRow.degree : BodyRow.metre);
    for (let i: number = 0; i < count; ++i) {
      slopes[i * count + i] = units[i]! * scales[i]!;
      slopes[(count + i) * count + i] = -units[i]! * scales[i]!;
    }
    return {
      group: { kinds: new Uint8Array(2 * count).fill(Solve.ConstrainedRow.atMost), values: bounds, slopes },
      name: (): string => id,
      unit: (row: number): IBodySource.IUnit => ({ amount: 1 / scales[row % count]!,
        unit: own[row % count]!.type === "turn" ? "deg" : "m" }),
      read(point: Float64Array): void {
        take(id, point, at);
        for (const [i, { least, most }] of own.entries()) {
          bounds[i] = scales[i]! * (values[i]! * units[i]! - most);
          bounds[count + i] = scales[i]! * (least - values[i]! * units[i]!);
        }
      },
    };
  }
  return { motions, choices, rows, take };
}
