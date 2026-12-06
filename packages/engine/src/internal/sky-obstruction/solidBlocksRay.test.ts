import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieHalfSpacePlane } from "@automovie/interface";
import { solidBlocksRay } from "./solidBlocksRay";

// Unit cube [1, 2]^3 as six half-spaces dot(n, p) <= offset.
const CUBE: IAutoMovieHalfSpacePlane[] = [
  { normal: { x: 1, y: 0, z: 0 }, offset: 2 },
  { normal: { x: -1, y: 0, z: 0 }, offset: -1 },
  { normal: { x: 0, y: 1, z: 0 }, offset: 2 },
  { normal: { x: 0, y: -1, z: 0 }, offset: -1 },
  { normal: { x: 0, y: 0, z: 1 }, offset: 2 },
  { normal: { x: 0, y: 0, z: -1 }, offset: -1 },
];

function blocks(origin: { x: number; y: number; z: number }, direction: { x: number; y: number; z: number }, maxDistance: number): boolean {
  return solidBlocksRay({ origin, direction, planes: CUBE, maxDistance });
}

describe("solidBlocksRay", (): void => {
  test("blocks a ray through the cube and counts an entry at the maximum distance", (): void => {
    assert.equal(blocks({ x: 0, y: 1.5, z: 1.5 }, { x: 1, y: 0, z: 0 }, 10), true);
    assert.equal(blocks({ x: 0, y: 1.5, z: 1.5 }, { x: 1, y: 0, z: 0 }, 1), true);
    assert.equal(blocks({ x: 0, y: 1.5, z: 1.5 }, { x: 1, y: 0, z: 0 }, 0.999), false);
  });

  test("misses beside the cube and behind the origin", (): void => {
    assert.equal(blocks({ x: 0, y: 3, z: 1.5 }, { x: 1, y: 0, z: 0 }, 10), false);
    assert.equal(blocks({ x: 3, y: 1.5, z: 1.5 }, { x: 1, y: 0, z: 0 }, 10), false);
  });

  test("decides a ray parallel to a face by which side of it the origin lies", (): void => {
    // Inside the y slab, moving along x: blocked; outside the slab: never.
    assert.equal(blocks({ x: 0, y: 1.5, z: 1.5 }, { x: 1, y: 0, z: 0 }, 10), true);
    assert.equal(blocks({ x: 0, y: 2.5, z: 1.5 }, { x: 1, y: 0, z: 0 }, 10), false);
  });

  test("a ray that only leaves the solid at distance zero has no positive exit", (): void => {
    assert.equal(blocks({ x: 2, y: 1.5, z: 1.5 }, { x: 1, y: 0, z: 0 }, 10), false);
    assert.equal(blocks({ x: 1.5, y: 1.5, z: 1.5 }, { x: 1, y: 0, z: 0 }, 10), true);
  });
});
