import type { IHumanLipTexels } from "./IHumanLipTexels";
import type { IHumanPoreTexels } from "./IHumanPoreTexels";

/**
 * Bounded per-row scratch shared across skin texel passes that visit rows in
 * lockstep (`y = 0 .. size - 1`).
 *
 * Allocated locally per bake call so memory stays `O(size)` rather than
 * `O(size^2)`. Each column `x` holds exact binary64 barycentrics, lip share and
 * pore depth for the active row only, cleared by `reset` before each row.
 */
export interface IHumanSkinTexelRow {
  /** Row width in texels (`unwrap.size`). */
  readonly size: number;

  /**
   * Per-column validity bitmask for the active row:
   * - bit 0 (`1`): `w0`, `w1`, `w2` hold exact barycentrics for column `x`
   * - bit 1 (`2`): `lip` holds exact `weigh(triangle, weights)` for `(lipW0..2)`
   * - bit 2 (`4`): `pore` holds exact `depth(triangle, weights, poreLip)` for `(poreW0..2, poreLip)`
   */
  readonly flags: Uint8Array;

  /** First barycentric weight per column of the active row. */
  readonly w0: Float64Array;

  /** Second barycentric weight per column of the active row. */
  readonly w1: Float64Array;

  /** Third barycentric weight per column of the active row. */
  readonly w2: Float64Array;

  /** Clear every column flag before starting the next row. */
  reset(): void;

  /**
   * Read the lip share at `column`, reusing the active row's value only when
   * every barycentric weight matches by `Object.is`.
   */
  readLip(
    column: number,
    triangle: number,
    weights: readonly [number, number, number],
    reader: Pick<IHumanLipTexels, "weigh">,
  ): number;

  /**
   * Read the pore depth at `column`, reusing the active row's value only when
   * every barycentric weight and `vermilion` match by `Object.is`.
   */
  readPore(
    column: number,
    triangle: number,
    weights: readonly [number, number, number],
    vermilion: number,
    reader: Pick<IHumanPoreTexels, "depth">,
  ): number;
}
