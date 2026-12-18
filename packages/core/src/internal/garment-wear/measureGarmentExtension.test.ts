import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { measureGarmentExtension } from "./measureGarmentExtension";

describe("measureGarmentExtension", (): void => {
  // One face whose grain runs along x, stretched 10 % along it and 5 % across it.
  const topology = {
    indices: [0, 1, 2],
    particles: [0, 1, 2],
    flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
    panels: ["front", "front", "front"],
  } as unknown as Parameters<typeof measureGarmentExtension>[0];
  const pattern = {
    panels: [{ id: "front", grain: { x: 1, y: 0 } }],
  } as unknown as Parameters<typeof measureGarmentExtension>[1];
  const pose: number[] = [0, 0, 0, 1.1, 0, 0, 0, 1.05, 0];

  it("names the widest stretch with its extensions along the grain and across it", (): void => {
    const { extension, place, yarns } = measureGarmentExtension(topology, pattern, pose);
    assert.ok(Math.abs(extension - 0.1) < 1e-12);
    assert.equal(place, "\"front\" at (0.333, 0.333)");
    const [along, across] = yarns.match(/-?\d+(\.\d+)?(e-?\d+)?/g)!.map(Number);
    assert.ok(Math.abs(along! - 0.1) < 1e-12);
    assert.ok(Math.abs(across! - 0.05) < 1e-12);
    assert.match(yarns, /^, \S+ along its grain and \S+ across it$/);
  });
});
