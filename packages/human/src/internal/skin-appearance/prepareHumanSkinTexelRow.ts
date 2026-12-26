import type { IHumanLipTexels } from "./IHumanLipTexels";
import type { IHumanPoreTexels } from "./IHumanPoreTexels";
import type { IHumanSkinTexelRow } from "./IHumanSkinTexelRow";

/**
 * Allocate bounded per-row scratch (`O(size)`) for sharing barycentrics, lip
 * share and pore depth across passes that process skin images in row order.
 *
 * Callers invoke `reset()` before each row `y`. Cached lip and pore entries
 * reuse a value only when every input (`weights` and `vermilion`) matches by
 * `Object.is`, including the sign of zero.
 *
 * @param size Image edge in texels.
 */
export function prepareHumanSkinTexelRow(size: number): IHumanSkinTexelRow {
  const flags: Uint8Array = new Uint8Array(size);
  const w0: Float64Array = new Float64Array(size);
  const w1: Float64Array = new Float64Array(size);
  const w2: Float64Array = new Float64Array(size);
  const lipW0: Float64Array = new Float64Array(size);
  const lipW1: Float64Array = new Float64Array(size);
  const lipW2: Float64Array = new Float64Array(size);
  const lip: Float64Array = new Float64Array(size);
  const poreW0: Float64Array = new Float64Array(size);
  const poreW1: Float64Array = new Float64Array(size);
  const poreW2: Float64Array = new Float64Array(size);
  const poreLip: Float64Array = new Float64Array(size);
  const pore: Float64Array = new Float64Array(size);

  return {
    size,
    flags,
    w0,
    w1,
    w2,
    reset(): void {
      flags.fill(0);
    },
    readLip(
      column: number,
      triangle: number,
      weights: readonly [number, number, number],
      reader: Pick<IHumanLipTexels, "weigh">,
    ): number {
      const a: number = weights[0];
      const b: number = weights[1];
      const c: number = weights[2];
      if (
        (flags[column]! & LIP_FLAG) !== 0 &&
        same(lipW0[column]!, a) &&
        same(lipW1[column]!, b) &&
        same(lipW2[column]!, c)
      )
        return lip[column]!;
      const value: number = reader.weigh(triangle, weights);
      lipW0[column] = a;
      lipW1[column] = b;
      lipW2[column] = c;
      lip[column] = value;
      flags[column] = flags[column]! | LIP_FLAG;
      return value;
    },
    readPore(
      column: number,
      triangle: number,
      weights: readonly [number, number, number],
      vermilion: number,
      reader: Pick<IHumanPoreTexels, "depth">,
    ): number {
      const a: number = weights[0];
      const b: number = weights[1];
      const c: number = weights[2];
      if (
        (flags[column]! & PORE_FLAG) !== 0 &&
        same(poreLip[column]!, vermilion) &&
        same(poreW0[column]!, a) &&
        same(poreW1[column]!, b) &&
        same(poreW2[column]!, c)
      )
        return pore[column]!;
      const value: number = reader.depth(triangle, weights, vermilion);
      poreW0[column] = a;
      poreW1[column] = b;
      poreW2[column] = c;
      poreLip[column] = vermilion;
      pore[column] = value;
      flags[column] = flags[column]! | PORE_FLAG;
      return value;
    },
  };
}

/** Exact IEEE-754 finite equality including the sign of zero (`+0` vs `-0`). */
function same(a: number, b: number): boolean {
  return a === b && (a !== 0 || 1 / a === 1 / b);
}

/** Bitmask flag for a cached lip share on the active row. */
const LIP_FLAG: number = 2;

/** Bitmask flag for a cached pore depth on the active row. */
const PORE_FLAG: number = 4;
