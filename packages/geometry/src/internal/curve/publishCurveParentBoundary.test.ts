import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCurveBoundary64, IAutoMovieCurveBoundaryEdge64 } from "@automovie/interface";

import { publishCurveParentBoundary } from "./publishCurveParentBoundary";

const edge: IAutoMovieCurveBoundaryEdge64 = {
  id: "neck",
  ownerRegion: "trunk",
  ownerBone: "spine",
  consumerRegion: "head",
  consumerBone: "skull",
};

function boundary(id: string = "neck"): IAutoMovieCurveBoundary64 {
  const span = [
    [1, 0, 0],
    [1, 1, 0],
    [-1, 1, 0],
    [-1, 0, 0],
  ] as IAutoMovieCurveBoundary64["fullJ"][number];
  return {
    id,
    section: {
      type: "cubicBezier",
      name: id,
      closed: true,
      unit: "mm",
      phaseUnit: "turn",
      phaseIntervals: [1],
      spans: [span],
    },
    fullJ: [span],
    longitudinalUnit: "mm",
    longitudinalAxis: [0, 0, 1],
  };
}

describe("publishCurveParentBoundary", () => {
  test("publishes a frozen copy on the owner's edge once", () => {
    const edges = new Map([["neck", edge]]);
    const published = new Map();
    const source = boundary();
    const operator = publishCurveParentBoundary(edges, published, "trunk", "spine", source);
    assert.equal(operator.edge, edge);
    assert.deepEqual(operator.value, source);
    assert.notEqual(operator.value, source);
    assert.equal(Object.isFrozen(operator), true);
    assert.equal(published.get("neck"), operator);
    assert.throws(
      () => publishCurveParentBoundary(edges, published, "trunk", "spine", boundary()),
      /Wrong or repeated parent boundary owner/,
    );
  });

  test("refuses another owner, an undeclared edge or an invalid boundary", () => {
    const edges = new Map([["neck", edge]]);
    assert.throws(
      () => publishCurveParentBoundary(edges, new Map(), "head", "spine", boundary()),
      /Wrong or repeated parent boundary owner/,
    );
    assert.throws(
      () => publishCurveParentBoundary(edges, new Map(), "trunk", "spine", boundary("waist")),
      /Wrong or repeated parent boundary owner/,
    );
    const published = new Map();
    assert.throws(
      () => publishCurveParentBoundary(edges, published, "trunk", "spine", { ...boundary(), fullJ: [] }),
      /Complete physical derivative spans/,
    );
    // A refused boundary leaves its id free.
    assert.equal(published.size, 0);
  });
});
