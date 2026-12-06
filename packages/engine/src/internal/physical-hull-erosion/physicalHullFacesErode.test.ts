import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { physicalHullFacesErode } from "./physicalHullFacesErode";

describe("physicalHullFacesErode", () => {
  it("moves every face of a box inward by the depth", () => {
    // The 2 x 4 x 6 box centred at the origin eroded by 0.5 is the 1 x 3 x 5
    // box: its corners are (±0.5, ±1.5, ±2.5).
    const eroded = physicalHullFacesErode(buildPhysicalHullFaces(box(1, 2, 3)), 0.5);
    assert.equal(eroded.length, 8);
    for (const p of eroded)
      for (const [value, half] of [[p.x, 0.5], [p.y, 1.5], [p.z, 2.5]] as const)
        assert.ok(Math.abs(Math.abs(value) - half) <= 1e-12, `${value}`);
  });

  it("refuses a depth reaching the hull's inner depth", () => {
    // The box's centre lies 1 from its nearest faces.
    assert.throws(() => physicalHullFacesErode(buildPhysicalHullFaces(box(1, 2, 3)), 1), /volume/);
  });
});

function box(x: number, y: number, z: number): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  for (const i of [-x, x]) for (const j of [-y, y]) for (const k of [-z, z]) points.push({ x: i, y: j, z: k });
  return points;
}
