import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { hullMass } from "./hullMass";

describe("hullMass", () => {
  it("measures a translated unit cube's volume, centroid and principal moments", () => {
    // A uniform unit cube has volume 1 and moments m(a² + b²)/12 = 1/6.
    const cube = hullMass(corners(0, 1));
    close(cube.volume, 1);
    vector(cube.centerOfMass, point(0.5, 0.5, 0.5));
    vector(cube.inertia, point(1 / 6, 1 / 6, 1 / 6));
  });

  it("ignores interior points of a cuboid and keeps its principal moments", () => {
    // The 2 x 3 x 4 cuboid has volume 24, centre (-2, 0.5, 4) and per-mass
    // principal moments (2² + 3²)/12, (2² + 4²)/12 and (3² + 4²)/12.
    const points: IAutoMovieVector3[] = [];
    for (const x of [-3, -1]) for (const y of [-1, 2]) for (const z of [2, 6]) points.push(point(x, y, z));
    points.push(point(-1, 0.5, 4), point(-2, 0.5, 4));
    const cuboid = hullMass(points);
    close(cuboid.volume, 24);
    vector(cuboid.centerOfMass, point(-2, 0.5, 4));
    vector(cuboid.inertia, point(13 / 12, 20 / 12, 25 / 12));
  });

  it("refuses planar vertices, which span no volume", () => {
    assert.throws(() => hullMass([point(), point(1), point(0, 1), point(1, 1)]), Error);
  });
});

function point(x = 0, y = 0, z = 0): IAutoMovieVector3 {
  return { x, y, z };
}

function corners(low: number, high: number): IAutoMovieVector3[] {
  const output: IAutoMovieVector3[] = [];
  for (const x of [low, high])
    for (const y of [low, high]) for (const z of [low, high]) output.push(point(x, y, z));
  return output;
}

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} vs ${expected}`);
}

function vector(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  close(actual.x, expected.x);
  close(actual.y, expected.y);
  close(actual.z, expected.z);
}
