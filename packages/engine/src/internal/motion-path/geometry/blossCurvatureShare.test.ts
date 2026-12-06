import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { blossCurvatureShare } from "./blossCurvatureShare";

describe("blossCurvatureShare", () => {
  test("runs from 0 to 1 through 1/2 at the middle", () => {
    assert.equal(blossCurvatureShare(0), 0);
    assert.equal(blossCurvatureShare(1), 1);
    assert.equal(blossCurvatureShare(0.5), 0.5);
  });

  test("is point-symmetric about the middle: s(t) + s(1 - t) = 1", () => {
    for (const t of [0.1, 0.25, 0.4]) assert.ok(Math.abs(blossCurvatureShare(t) + blossCurvatureShare(1 - t) - 1) < 1e-15);
  });

  test("leaves both ends with zero slope", () => {
    const h: number = 1e-6;
    assert.ok(blossCurvatureShare(h) / h < 1e-5);
    assert.ok((1 - blossCurvatureShare(1 - h)) / h < 1e-5);
  });
});
