import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { admit } from "./admit";
import { transform } from "./transform";
import type { IAutoMovieLoftSectionBoundary } from "../../../geometry/loft/IAutoMovieLoftSectionBoundary";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";

const jets = (
  extent: IAutoMovieViewSectionField.IStationJet,
  shoulder: IAutoMovieViewSectionField.IStationJet,
): IAutoMovieLoftViewRead.IJets => ({
  extents: [extent, extent, extent, extent],
  shoulders: [shoulder, shoulder, shoulder, shoulder],
});
const a: IAutoMovieLoftViewRead.IJets = jets([2, 0.2, 0.02], [0.4, 0, 0]);
const b: IAutoMovieLoftViewRead.IJets = jets([3, -0.1, 0], [0.6, 0.01, 0]);
const bridge = (
  s0: number,
  s1: number,
  controls = [transform(a), transform(b)] as const,
): IAutoMovieLoftSectionBoundary.IBridge => ({
  kind: "native",
  ends: [
    { station: s0, inputs: a },
    { station: s1, inputs: b },
  ],
  controls,
});

describe("admit", () => {
  test("admits a bridge at its ends and inside", () => {
    for (const s of [0, 4, 10]) assert.equal(admit(bridge(0, 10), s), null, `${s}`);
  });

  test("refuses an outside station or stations that do not increase", () => {
    for (const [s0, s1, s] of [
      [0, 10, -1e-9],
      [0, 10, 10.5],
      [10, 10, 10],
    ])
      assert.match(admit(bridge(s0!, s1!), s!) ?? "", /outside station/);
  });

  test("refuses non-finite controls", () => {
    const broken = transform(b);
    broken.curvature[3] = Infinity;
    assert.match(admit(bridge(0, 10, [transform(a), broken]), 5) ?? "", /malformed/);
  });

  test("refuses controls that differ from the exact endpoints", () => {
    const moved = transform(b);
    moved.value[0] = moved.value[0]! + 1e-9;
    assert.match(admit(bridge(0, 10, [transform(a), moved]), 5) ?? "", /differ from its exact source/);
  });
});
