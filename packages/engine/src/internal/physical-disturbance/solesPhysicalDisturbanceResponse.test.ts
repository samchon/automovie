import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";
import { solesPhysicalDisturbanceResponse } from "./solesPhysicalDisturbanceResponse";

describe("solesPhysicalDisturbanceResponse", () => {
  test("reads the pair's sole frames by side", () => {
    const left = { origin: { x: 0, z: 0.1 }, forward: { x: 1, z: 0 } };
    const right = { origin: { x: 0, z: -0.1 }, forward: { x: 1, z: 0 } };
    const scope = { pair: { left: { frame: left }, right: { frame: right } } } as unknown as AutoMovieEnginePhysicalDisturbanceResponse.IResponse;
    const soles = solesPhysicalDisturbanceResponse(scope);
    assert.equal(soles.left, left);
    assert.equal(soles.right, right);
  });
});
