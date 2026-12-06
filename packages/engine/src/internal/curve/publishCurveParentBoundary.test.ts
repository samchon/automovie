import type { IAutoMovieCurveBoundary64, IAutoMovieCurveBoundaryEdge64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
    const operator = publishCurveParentBoundary(edges, published, "r1", "trunk", "spine", source);
    assert.equal(operator.edge, edge);
    assert.equal(operator.contextRevision, "r1");
    assert.deepEqual(operator.value, source);
    assert.notEqual(operator.value, source);
    assert.equal(Object.isFrozen(operator), true);
    assert.equal(published.get("neck"), operator);
    assert.throws(
      () => publishCurveParentBoundary(edges, published, "r1", "trunk", "spine", boundary()),
      /Wrong or repeated anatomical boundary owner/,
    );
  });

  test("refuses another owner, an undeclared edge or an invalid boundary", () => {
    const edges = new Map([["neck", edge]]);
    assert.throws(
      () => publishCurveParentBoundary(edges, new Map(), "r1", "head", "spine", boundary()),
      /Wrong or repeated anatomical boundary owner/,
    );
    assert.throws(
      () => publishCurveParentBoundary(edges, new Map(), "r1", "trunk", "spine", boundary("waist")),
      /Wrong or repeated anatomical boundary owner/,
    );
    assert.throws(
      () => publishCurveParentBoundary(edges, new Map(), "r1", "trunk", "spine", { ...boundary(), fullJ: [] }),
      /Complete physical derivative spans/,
    );
  });
});
