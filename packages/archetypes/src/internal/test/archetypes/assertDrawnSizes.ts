import type {
  IAutoMovieModelBand,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import { quantity } from "../../authored-measures/quantity";
import type { IPartFixture } from "./IPartFixture";
import { openPartFixture } from "./openPartFixture";

/**
 * Leave one size of each part to a draw over its published band, and read from the finished
 * thing that size at the middle of the band, at both of its ends and without a draw.
 *
 * @param rows By what is read: the part with that size, its band, how the finished thing tells
 *   it, and how far that may miss where the thing ends at a slant.
 */
export function assertDrawnSizes(
  rows: Readonly<
    Record<
      string,
      {
        /** The part with the size; the one of its norm when absent. */
        readonly make: (size?: ReturnType<typeof quantity>) => IAutoMoviePartAssembly;
        readonly band: IAutoMovieModelBand;
        readonly read: (fixture: IPartFixture, id: string) => number;
        readonly within?: number;
      }
    >
  >,
): void {
  const use = (
    { make, band }: (typeof rows)[string],
    values?: IAutoMoviePartUse["values"],
  ): IAutoMoviePartUse =>
    A.use(make(quantity("size")), {
      draw: {
        family: "norm",
        units: { size: band.unit },
        unseeded: "midpoint",
        bands: { size: band },
      },
      ...(values !== undefined ? { values } : {}),
    });
  const fixture: IPartFixture = openPartFixture(
    Object.fromEntries(
      Object.entries(rows).flatMap(([name, row]) => [
        [name, use(row)],
        [`${name}/plain`, A.use(row.make())],
        [`${name}/least`, use(row, { size: row.band.minimum })],
        [`${name}/most`, use(row, { size: row.band.maximum })],
      ]),
    ),
  );
  try {
    for (const [name, { band, read, within = 1e-6 }] of Object.entries(rows))
      for (const [id, expected] of [
        [name, (band.minimum + band.maximum) / 2],
        [`${name}/plain`, (band.minimum + band.maximum) / 2],
        [`${name}/least`, band.minimum],
        [`${name}/most`, band.maximum],
      ] as const) {
        const actual: number = read(fixture, id);
        assert.ok(
          Math.abs(actual - expected) <= within,
          `${id}: ${actual} instead of ${expected}`,
        );
      }
  } finally {
    fixture.close();
  }
}
