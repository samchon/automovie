import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { edgesOf } from "./edgesOf";
import { prepareDiscs } from "./prepareDiscs";
import { preparePolygon } from "./preparePolygon";

// A 2 m square centred on (5, 0).
const SQUARE = edgesOf([
  { x: 4, y: 0, z: -1 },
  { x: 6, y: 0, z: -1 },
  { x: 6, y: 0, z: 1 },
  { x: 4, y: 0, z: 1 },
]);

describe("preparePolygon", () => {
  const polygon = preparePolygon(SQUARE);
  const discs = prepareDiscs(0.5);

  test("meets a face when the disc's rim reaches it", () => {
    // The near face is at x = 4; a 0.5 m disc from the origin at 1 m/s touches it after 3.5 s.
    const hit = polygon(0, 0, 1, 0, 0.5, discs);
    assert.ok(hit !== null);
    assert.equal(hit.time, 3.5);
    assert.deepEqual([hit.nx, hit.nz + 0], [-1, 0]);
  });

  test("meets a corner's rounded cap past the face's end", () => {
    // Travelling along z = 1.3, the disc clears the face but grazes the corner (4, 1).
    const hit = polygon(0, 1.3, 1, 0, 0.5, discs);
    assert.ok(hit !== null);
    // |(4 - t, 1 - 1.3)| = 0.5 at t = 4 - 0.4.
    assert.ok(Math.abs(hit.time - 3.6) < 1e-12, `${hit.time}`);
  });

  test("misses a polygon the disc passes by or moves away from", () => {
    assert.equal(polygon(0, 3, 1, 0, 0.5, discs), null);
    assert.equal(polygon(0, 0, -1, 0, 0.5, discs), null);
  });
});
