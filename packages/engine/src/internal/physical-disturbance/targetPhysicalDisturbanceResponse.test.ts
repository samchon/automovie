import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { targetPhysicalDisturbanceResponse } from "./targetPhysicalDisturbanceResponse";

describe("targetPhysicalDisturbanceResponse", () => {
  const authored = { position: { x: 1, z: 0 }, velocity: { x: 0, z: 0 } };
  const target = { position: { x: 2, z: 0 }, velocity: { x: 0, z: 0 } };

  test("aims at the stepped pair's target", () => {
    const scope = { authored, pair: { target } } as unknown as AutoMovieEnginePhysicalDisturbanceResponse.IResponse;
    assert.equal(targetPhysicalDisturbanceResponse(scope), target);
  });

  test("aims at the authored state without a pair", () => {
    const scope = { authored, pair: undefined } as unknown as AutoMovieEnginePhysicalDisturbanceResponse.IResponse;
    assert.equal(targetPhysicalDisturbanceResponse(scope), authored);
  });
});
