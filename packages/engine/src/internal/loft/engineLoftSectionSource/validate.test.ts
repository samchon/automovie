import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieLoftChain, IAutoMovieLoftSectionSourceBinding, IAutoMovieLoftViewSource, IAutoMovieViewOutline } from "@automovie/interface";

import { create } from "../../curve/engineViewOutline/create";
import { validate } from "./validate";

const constant = (v: number): IAutoMovieViewOutline.IOutline => {
  const out: IAutoMovieViewOutline.IResult = create({
    knots: [
      { site: "low", station: 0, value: v },
      { site: "high", station: 10, value: v },
    ],
  });
  if (!out.success) throw new Error(out.errors.map(({ reason }) => reason).join("\n"));
  assert.ok(out.value !== null);
  return out.value;
};
const data: IAutoMovieLoftViewSource.ISource = {
  kind: "view",
  extents: [constant(2), constant(2), constant(-2), constant(-2)],
  fullness: { kind: "shoulder", owner: constant(0.4), departures: null },
  domain: [0, 10],
  caps: [],
};
const layer = (y: number): IAutoMovieLoftChain.ILayer => ({ y, coefficients: [y, 1], slopes: [0, 0] });
const row = (y: number): IAutoMovieLoftSectionSourceBinding => ({
  station: y,
  value: [y, 1],
  slope: [0, 0],
  curvature: null,
  unavailable: null,
});
const base: IAutoMovieLoftChain = {
  name: "torso",
  basis: "spline",
  order: 1,
  rule: "polar",
  samples: 4,
  layers: [layer(0), layer(5), layer(10)],
};
const bound: IAutoMovieLoftChain = { ...base, nativeSource: { kind: "view", data, rows: [row(0), row(5), row(10)] } };

describe("validate", () => {
  test("returns nothing for a chain without a native source", () => {
    assert.equal(validate(base, 0, 1), null);
  });

  test("returns the native source of a span whose rows still match", () => {
    assert.equal(validate(bound, 1, 2), bound.nativeSource);
  });

  test("refuses a changed basis or rule by the chain's name", () => {
    assert.throws(() => validate({ ...bound, rule: "sagittal" }, 0, 1), /native source of torso has a changed basis\/rule/);
    const { basis: _, ...harmonic } = bound;
    assert.throws(() => validate(harmonic, 0, 1), /changed basis\/rule/);
  });

  test("refuses a span endpoint rewritten after binding", () => {
    const rewritten: IAutoMovieLoftChain = { ...bound, layers: [layer(0), { ...layer(5), coefficients: [5, 2] }, layer(10)] };
    assert.throws(() => validate(rewritten, 1, 2), /rows of torso at 5 were rewritten/);
    // Only the span's own endpoints are checked.
    assert.equal(validate(rewritten, 0, 0), rewritten.nativeSource);
  });

  test("refuses a stale section endpoint before reading the source", () => {
    const stale: IAutoMovieLoftChain.ILayer = {
      ...layer(0),
      sectionSource: {
        kind: "endpoint",
        field: { kind: "basis", order: 1, rows: [[0, 1], [0, 0], [0, 0]] },
        snapshot: { kind: "basis", order: 1, rows: [[0, 1], [0, 0], [0, 0]] },
        binding: row(1),
      },
    };
    assert.throws(() => validate({ ...base, layers: [stale, layer(5)] }, 0, 1), /stale or malformed/);
  });
});
