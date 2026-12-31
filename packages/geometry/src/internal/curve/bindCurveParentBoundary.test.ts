import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCurveBoundary64, IAutoMovieCurveBoundaryEdge64 } from "@automovie/interface";

import type { AutoMovieGeometryCurveParentContext } from "../../geometry/curve/AutoMovieGeometryCurveParentContext";
import { bindCurveParentBoundary } from "./bindCurveParentBoundary";

const edge: IAutoMovieCurveBoundaryEdge64 = {
  id: "neck",
  ownerRegion: "trunk",
  ownerBone: "spine",
  consumerRegion: "head",
  consumerBone: "skull",
};
const value = { id: "neck", section: { name: "neck" } } as IAutoMovieCurveBoundary64;
const operator: AutoMovieGeometryCurveParentContext.IPublication = { edge, value };
const edges = new Map([["neck", edge]]);
const published = new Map([["neck", operator]]);

describe("bindCurveParentBoundary", () => {
  test("hands the consumer the published boundary", () => {
    assert.equal(bindCurveParentBoundary(edges, published, "head", "skull", operator), value);
  });

  test("refuses a wrong consumer and a publication that only equals the genuine one", () => {
    for (const [region, bone, candidate] of [
      ["trunk", "skull", operator],
      ["head", "spine", operator],
      ["head", "skull", { ...operator }],
      ["head", "skull", { ...operator, edge: { ...edge, ownerBone: "hip" } }],
      ["head", "skull", { ...operator, value: { ...value, id: "waist" } }],
    ] as const)
      assert.throws(
        () => bindCurveParentBoundary(edges, published, region, bone, candidate),
        /Stale, forged or wrong parent boundary connection/,
      );
  });

  test("refuses a boundary that its owner has not published", () => {
    assert.throws(
      () => bindCurveParentBoundary(edges, new Map(), "head", "skull", operator),
      /Stale, forged or wrong parent boundary connection/,
    );
  });
});
