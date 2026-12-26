import { readGeometryRefusal } from "../../test/engine/geometry/readGeometryRefusal";
import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { CHAIN } from "./CHAIN";
import { create } from "./create";
import type { IAutoMovieLoftSectionBoundary } from "../../../geometry/loft/IAutoMovieLoftSectionBoundary";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";
import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";

const { log } = AutoMovieGeometryMath;
const jets = (
  extent: IAutoMovieViewSectionField.IStationJet,
  shoulder: IAutoMovieViewSectionField.IStationJet,
): IAutoMovieLoftViewRead.IJets => ({
  extents: [extent, extent, extent, extent],
  shoulders: [shoulder, shoulder, shoulder, shoulder],
});
const first: IAutoMovieLoftSectionBoundary.IEnd = { station: 0, inputs: jets([2, 0.2, 0.02], [0.4, 0, 0]) };
const last: IAutoMovieLoftSectionBoundary.IEnd = { station: 10, inputs: jets([3, -0.1, 0], [0.6, 0.01, 0]) };

describe("create", () => {
  test("bridges copies of the endpoint jets with their transformed controls", () => {
    const out: IAutoMovieResult<
      IAutoMovieLoftSectionBoundary.IBridge,
      IAutoMovieGeometryError,
      null
    > = create(first, last);
    assert.ok(out.success);
    if (!out.success) return;
    assert.equal(out.value.kind, "native");
    assert.deepEqual(out.value.ends, [first, last]);
    assert.notEqual(out.value.ends[0].inputs.extents[0], first.inputs.extents[0]);
    // log v has slope v' / v and curvature v'' / v - (v' / v)^2. The logit of v has slope
    // v' / (v (1 - v)) and, without v'', curvature (2 v - 1) times the square of that slope.
    const expected: readonly (readonly [number, number, number])[][] = [
      [[log(2), 0.1, 0], [log(2 / 3), 0, 0]],
      [[log(3), -1 / 30, -1 / 900], [log(3 / 2), 1 / 24, 1 / 2880]],
    ];
    out.value.controls.forEach((control, end: number): void => {
      for (let q: number = 0; q < 8; q++)
        [control.value[q]!, control.slope[q]!, control.curvature[q]!].forEach((v: number, order: number): void =>
          assert.ok(Math.abs(v - expected[end]![q < 4 ? 0 : 1]![order]!) < 1e-15, `end ${end} control ${q} order ${order}: ${v}`),
        );
    });
  });

  test("refuses a chain endpoint by name", () => {
    const chain: IAutoMovieLoftSectionBoundary.IEnd = {
      station: 10,
      inputs: { ...last.inputs, touch: last.inputs.extents },
    };
    assert.deepEqual(readGeometryRefusal(create(first, chain)), CHAIN);
  });

  test("refuses stations that do not increase and invalid scalars", () => {
    for (const [a, b] of [
      [first, { ...last, station: 0 }],
      [first, { ...last, inputs: jets([3, 0, 0], [1, 0, 0]) }],
    ] as const) {
      const out = create(a, b);
      assert.equal(out.success, false);
      if (!out.success) assert.match(readGeometryFailureReason(out), /two increasing stations/);
    }
  });

  test("refuses an endpoint whose log slope overflows", () => {
    // 1 / 1e-310 = 1e310 rounds to an infinity.
    const out = create(first, { station: 10, inputs: jets([1e-310, 1, 0], [0.5, 0, 0]) });
    assert.equal(out.success, false);
    if (!out.success) assert.match(readGeometryFailureReason(out), /not finitely representable/);
  });
});
