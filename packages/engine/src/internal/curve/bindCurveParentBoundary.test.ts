import type { IAutoMovieCurveBoundary64, IAutoMovieCurveBoundaryEdge64 } from "@automovie/interface";

import type { AutoMovieEngineCurveParentContext } from "../../geometry/AutoMovieEngineCurveParentContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bindCurveParentBoundary } from "./bindCurveParentBoundary";

const edge: IAutoMovieCurveBoundaryEdge64 = {
  id: "neck",
  ownerRegion: "trunk",
  ownerBone: "spine",
  consumerRegion: "head",
  consumerBone: "skull",
};
const value = { id: "neck", section: { name: "neck" } } as IAutoMovieCurveBoundary64;
const operator: AutoMovieEngineCurveParentContext.IPublication = { edge, contextRevision: "r1", value };
const edges = new Map([["neck", edge]]);
const published = new Map([["neck", operator]]);

describe("bindCurveParentBoundary", () => {
  test("hands the consumer the published boundary", () => {
    assert.equal(bindCurveParentBoundary(edges, published, "r1", "head", "skull", operator), value);
  });

  test("refuses a wrong consumer, a stale revision or a forged publication", () => {
    for (const [region, bone, revision, candidate] of [
      ["trunk", "skull", "r1", operator],
      ["head", "spine", "r1", operator],
      ["head", "skull", "r2", operator],
      ["head", "skull", "r1", { ...operator }],
      ["head", "skull", "r1", { ...operator, edge: { ...edge, ownerBone: "hip" } }],
      ["head", "skull", "r1", { ...operator, value: { ...value, id: "waist" } }],
    ] as const)
      assert.throws(
        () => bindCurveParentBoundary(edges, published, revision, region, bone, candidate),
        /Stale, forged or wrong anatomical connection/,
      );
  });
});
