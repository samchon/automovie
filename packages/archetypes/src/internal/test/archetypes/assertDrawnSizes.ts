import type {
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { IPartFixture } from "./IPartFixture";
import { archetypeRange } from "./archetypeRange";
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
        readonly make: (size?: IAutoMovieModelDeclaration.IQuantity<string>) => IAutoMoviePartAssembly;
        readonly band: IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>>;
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
    AutoMovieArchetypePart.use(make(AutoMovieArchetypeMeasure.quantity("size")), {
      draw: {
        family: "norm",
        units: { size: band.unit },
        unseeded: "midpoint",
        bands: { size: band },
      },
      ...(values !== undefined ? { values } : {}),
    });
  const sizes = Object.entries(rows).map(([name, row]) => ({ name, row, range: archetypeRange(row.band) }));
  const fixture: IPartFixture = openPartFixture(
    Object.fromEntries(
      sizes.flatMap(({ name, row, range }) => [
        [name, use(row)],
        [`${name}/plain`, AutoMovieArchetypePart.use(row.make())],
        [`${name}/least`, use(row, { size: range.minimum })],
        [`${name}/most`, use(row, { size: range.maximum })],
      ]),
    ),
  );
  try {
    for (const { name, row: { read, within = 1e-6 }, range } of sizes)
      for (const [id, expected] of [
        [name, (range.minimum + range.maximum) / 2],
        [`${name}/plain`, (range.minimum + range.maximum) / 2],
        [`${name}/least`, range.minimum],
        [`${name}/most`, range.maximum],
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
