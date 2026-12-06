import type { IAutoMoviePhysicalSegment, IAutoMoviePhysicalShape } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { hydrodynamicsVolume } from "./hydrodynamicsVolume";

describe("hydrodynamicsVolume", () => {
  const base = {
    id: "shape",
    material: "flesh",
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const segment = (shapes: IAutoMoviePhysicalShape[]): IAutoMoviePhysicalSegment => ({
    bone: "torso",
    neutral: base.transform,
    mass: 1,
    centerOfMass: { x: 0, y: 0, z: 0 },
    inertia: { x: 1, y: 1, z: 1 },
    inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
    shapes,
  });

  test("sums sphere, capsule, box and hull volumes", () => {
    const cube = [0, 1].flatMap((x) => [0, 1].flatMap((y) => [0, 1].map((z) => ({ x, y, z }))));
    const volume: number = hydrodynamicsVolume(
      segment([
        { ...base, kind: "sphere", radius: 1 },
        { ...base, kind: "capsule", radius: 1, halfLength: 1 },
        { ...base, kind: "box", halfExtents: { x: 1, y: 2, z: 3 } },
        { ...base, kind: "hull", points: cube },
      ]),
    );
    const want: number = (4 / 3) * Math.PI + (2 * Math.PI + (4 / 3) * Math.PI) + 48 + 1;
    assert.ok(nclose(volume, want, 1e-12));
  });

  test("is zero without shapes", () => {
    assert.equal(hydrodynamicsVolume(segment([])), 0);
  });
});
