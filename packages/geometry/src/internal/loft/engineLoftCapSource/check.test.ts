import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { create as outline } from "../../curve/engineViewOutline/create";
import { readGeometryRefusal } from "../../test/engine/geometry/readGeometryRefusal";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import { retain as retainSection } from "../engineLoftSectionSource/retain";
import type { Pole } from "./Pole";
import { check } from "./check";
import { retain } from "./retain";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftViewSource } from "../../../geometry/loft/IAutoMovieLoftViewSource";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";

const constant = (value: number): IAutoMovieViewOutline.IOutline => {
  const made: IAutoMovieViewOutline.IResult = outline({
    knots: [0, 12].map((station: number) => ({ site: `s${station}`, station, value })),
  });
  if (!made.success) throw new Error(made.errors[0]?.reason);
  return made.value;
};
const data: IAutoMovieLoftViewSource.ISource = {
  kind: "view",
  extents: [constant(2), constant(2), constant(-2), constant(-2)],
  fullness: { kind: "shoulder", owner: constant(0.4), departures: null },
  domain: [0, 12],
  caps: [],
};
const layer = (y: number, control: number): IAutoMovieLoftChain.ILayer => ({ y, coefficients: [control, 1], slopes: [0, 0] });
/** Layers at 0 and 10 below a pole at 12, all bound to the view source. */
const bound: IAutoMovieLoftChain = retainSection(
  {
    name: "column",
    basis: "spline",
    order: 1,
    rule: "polar",
    samples: 4,
    layers: [layer(0, 2), layer(10, 2)],
    pole: { end: "top", point: [0, 12, 0] },
  },
  data,
);
const chain: IAutoMovieLoftChain = requireGeometryValue(
  retain(bound, { at: () => ({ origin: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] }) }),
);
const pole: Pole = chain.pole!;

describe("check", () => {
  test("admits a cap source that still belongs to its chain", () => {
    assert.equal(check(chain, pole).success, true);
  });

  test("refuses a source of another station and a pole that has moved", () => {
    for (const moved of [
      { ...pole, source: { ...pole.source!, station: 11 } },
      { ...pole, point: [0, 12, 1] },
    ] satisfies Pole[])
      assert.match(readGeometryRefusal(check(chain, moved)), /original top cap of column is stale or unsupported/);
  });

  test("refuses an end layer that has changed since, with its own source rows or with the old ones", () => {
    const layers: IAutoMovieLoftChain.ILayer[] = [layer(0, 2), layer(10, 3)];
    assert.match(readGeometryRefusal(check({ ...chain, layers }, pole)), /rows of column at 10 were rewritten/);
    assert.match(readGeometryRefusal(check(retainSection({ ...chain, layers }, data), pole)), /original top cap of column is stale/);
  });
});
