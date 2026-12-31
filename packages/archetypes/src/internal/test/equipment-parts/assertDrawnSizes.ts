import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { IPartFixture } from "../archetypes/IPartFixture";
import { openPartFixture } from "../archetypes/openPartFixture";
import { portSites } from "../parts/portSites";

/** One size that a family publishes with a band, and how a test measures it. */
export interface IDrawnSize {
  readonly band: IAutoMovieModelBand;
  readonly unit?: AutoMovieModelUnit;

  /** The measured size, metres. `site` reads the place of a public site. */
  readonly read: (at: {
    readonly extent: ReturnType<IPartFixture["extent"]>;
    readonly site: (name: string) => IPartFixture.Triple;
  }) => number;
}

/**
 * Check that a part takes the middle and both ends of each published band from an enclosing
 * draw, one size at a time, and that the other sizes stay as they are.
 *
 * @param part Makes the part from its drawn sizes.
 * @param sizes The published sizes by name.
 * @param tolerance Of each measured size, metres.
 */
export function assertDrawnSizes<Size extends string>(
  part: (
    drawn: Readonly<Record<Size, IAutoMovieModelDeclaration.IBind<number, string>>>,
  ) => IAutoMoviePartAssembly,
  sizes: Readonly<Record<Size, IDrawnSize>>,
  tolerance: number = 1e-6,
): void {
  const names = Object.keys(sizes) as Size[];
  const by = <Value>(value: (name: Size) => Value): Record<Size, Value> =>
    Object.fromEntries(names.map((name) => [name, value(name)])) as Record<Size, Value>;
  const drawn: IAutoMoviePartAssembly = portSites(part(by((name) => AutoMovieArchetypeMeasure.quantity<string>(name))));
  const use = (values: Readonly<Record<string, number>>): IAutoMoviePartUse =>
    AutoMovieArchetypePart.use(drawn, {
      draw: {
        family: "equipment",
        unseeded: "midpoint",
        units: by((name) => sizes[name].unit ?? "m"),
        bands: by((name) => sizes[name].band),
      },
      values,
    });
  const parts: Record<string, IAutoMoviePartUse> = { middle: use({}) };
  for (const name of names)
    for (const end of ["minimum", "maximum"] as const)
      parts[`${name}/${end}`] = use({ [name]: sizes[name].band[end] });
  const fixture: IPartFixture = openPartFixture(parts);
  try {
    const measure = (id: string, name: Size): number =>
      sizes[name].read({
        extent: fixture.extent(id),
        site: (site) => fixture.port(id, `site:${site}`).at,
      });
    const near = (id: string, name: Size, expected: number): void => {
      const read: number = measure(id, name);
      assert.ok(Math.abs(read - expected) <= tolerance, `${id}: ${name} ${read}, not ${expected}`);
    };
    for (const name of names) {
      const { minimum, maximum } = sizes[name].band;
      const middle: number = (minimum + maximum) / 2;
      near("middle", name, middle);
      near(`${name}/minimum`, name, minimum);
      near(`${name}/maximum`, name, maximum);
      for (const other of names)
        if (other !== name) near(`${other}/maximum`, name, middle);
    }
  } finally {
    fixture.close();
  }
}
