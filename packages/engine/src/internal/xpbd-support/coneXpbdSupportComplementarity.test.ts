import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import { coneXpbdSupportComplementarity } from "./coneXpbdSupportComplementarity";

describe("coneXpbdSupportComplementarity", () => {
  const patch = (normal: number): AutoMovieEngineXpbdArticulation.IPatch =>
    ({ friction: 0.5, normal, normals: [0, 2], tangents: [1] }) as unknown as AutoMovieEngineXpbdArticulation.IPatch;

  test("bounds friction by the coefficient times the patch's total normal impulse", () => {
    assert.equal(coneXpbdSupportComplementarity(patch(1), [2, 9, 1]), 2);
  });

  test("allows no friction under a net pulling normal", () => {
    assert.equal(coneXpbdSupportComplementarity(patch(-5), [1, 0, 1]), 0);
  });
});
