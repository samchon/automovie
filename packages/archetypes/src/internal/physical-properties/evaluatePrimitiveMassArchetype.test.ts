import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPrimitiveMassArchetype } from "./IPrimitiveMassArchetype";
import { evaluatePrimitiveMassArchetype } from "./evaluatePrimitiveMassArchetype";

const ROUNDING: number = 1e-12;

function near(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= ROUNDING * Math.max(1, Math.abs(expected)), `${label}: ${actual} vs ${expected}`);
}

function solid(actual: IPrimitiveMassArchetype | null, volume: number, centroid: IAutoMovieVector3, unit: IAutoMovieVector3): void {
  assert.ok(actual !== null);
  near(actual.volume, volume, "volume");
  const axes: (keyof IAutoMovieVector3)[] = ["x", "y", "z"];
  for (const axis of axes) {
    near(actual.centroid[axis], centroid[axis], `centroid ${axis}`);
    near(actual.unit[axis], unit[axis], `unit ${axis}`);
  }
}

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

test("gives a box its volume and the moments across each pair of edges", (): void => {
  solid(evaluatePrimitiveMassArchetype({ type: "box", width: 1, height: 2, depth: 3 }), 6, ORIGIN, { x: 13 / 12, y: 10 / 12, z: 5 / 12 });
});

test("gives a sphere two fifths of its squared radius about every axis", (): void => {
  solid(evaluatePrimitiveMassArchetype({ type: "sphere", radius: 0.5 }), Math.PI / 6, ORIGIN, { x: 0.1, y: 0.1, z: 0.1 });
});

test("gives a cylinder r²/2 along its Y axis and r²/4 + h²/12 across it", (): void => {
  solid(evaluatePrimitiveMassArchetype({ type: "cylinder", radius: 1, height: 2 }), 2 * Math.PI, ORIGIN, { x: 7 / 12, y: 0.5, z: 7 / 12 });
});

test("centres a cone a quarter of its height above its middle, toward the base", (): void => {
  // 3r²/20 + 3h²/80 across and 3r²/10 along, for r = 1 and h = 4.
  solid(evaluatePrimitiveMassArchetype({ type: "cone", radius: 1, height: 4 }), (4 * Math.PI) / 3, { x: 0, y: 1, z: 0 }, { x: 0.75, y: 0.3, z: 0.75 });
});

test("adds a capsule's hemispheres to its cylinder by the parallel-axis theorem", (): void => {
  // r = 1, h = 2: the cylinder holds 0.6 of the volume. A hemisphere has 2r²/5 about its face's
  // diameter, so 2r²/5 + h²/4 + 3hr/8 = 2.15 about the capsule's centre.
  solid(evaluatePrimitiveMassArchetype({ type: "capsule", radius: 1, height: 2 }), (10 * Math.PI) / 3, ORIGIN, {
    x: 0.6 * (7 / 12) + 0.4 * 2.15,
    y: 0.6 * 0.5 + 0.4 * 0.4,
    z: 0.6 * (7 / 12) + 0.4 * 2.15,
  });
});

test("closes a capsule without a cylinder into a sphere", (): void => {
  solid(evaluatePrimitiveMassArchetype({ type: "capsule", radius: 1, height: 0 }), (4 * Math.PI) / 3, ORIGIN, { x: 0.4, y: 0.4, z: 0.4 });
});

test("bounds no volume under a plane", (): void => {
  assert.equal(evaluatePrimitiveMassArchetype({ type: "plane", width: 1, depth: 1 }), null);
});
