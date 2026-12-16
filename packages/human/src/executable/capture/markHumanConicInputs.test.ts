import { nclose } from "@automovie/config";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftSectionFrame,
  IAutoMovieMark,
  IAutoMovieMarkPolyline,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanConicSection } from "../../generation/body/surface/AutoMovieHumanConicSection";
import type { AutoMovieHumanCaptureCurves } from "./AutoMovieHumanCaptureCurves";
import { markHumanConicInputs } from "./markHumanConicInputs";

test("native knot circles retain eccentric guides and reflected frames without loft conversion", () => {
  const unavailable = (): never => {
    throw new Error("The reader attempted surface conversion.");
  };
  const reads: number[] = [];
  const rho: number = Math.SQRT2 - 1;
  const family: IAutoMovieHumanConicLoft.IFamily = {
    name: "tube",
    centres: [
      [0, 0, 0],
      [0, 40, 0],
    ],
    halves: [],
    up: [1, 0, 0],
    knots: [0, 40],
    layout: AutoMovieHumanConicSection.bilateral(0),
    // Centres at u=3 mm, with radii 20 and 30 mm.
    values: [[23, 33], [3, 3], [20, 30], [-17, -27], [rho, rho], [rho, rho]],
    native: {
      axis: {
        at(station: number): IAutoMovieLoftSectionFrame {
          reads.push(station);
          return { origin: [10, station, 100], u: [0, 0, 1], v: [1, 0, 0] };
        },
      },
      source: unavailable,
      part: unavailable,
      mirror: unavailable,
    },
  };
  const result: AutoMovieHumanCaptureCurves.IOutput = markHumanConicInputs({
    person: "actor",
    members: [{ family, mirrored: true }],
  });
  assert.ok(result.success);
  assert.deepEqual(reads, [0, 40]);
  assert.equal(result.value.length, 14);
  function line(path: string): IAutoMovieMarkPolyline {
    const mark: IAutoMovieMark | undefined = result.value.find(
      (m: IAutoMovieMark): boolean => m.path === `actor/${path}`,
    );
    assert.ok(mark?.shape.type === "polyline");
    return mark.shape;
  }
  // All coordinates below are mm. 1e-10 covers double arithmetic, including
  // round trips through the display's metre coordinates and subdivision.
  for (const sign of [1, -1]) {
    const name: string = sign === 1 ? "tube" : "tube.mirror";
    const axis: number[] = line(`${name}/axis`).points;
    const side: number[] = line(`${name}/guide/1`).points;
    assert.equal(axis.length, 6);
    assert.equal(side.length, 6);
    for (const [k, radius] of [20, 30].entries()) {
      assert.ok(nclose(1000 * axis[k * 3 + 2]!, sign * 100, 1e-10));
      assert.ok(nclose(1000 * side[k * 3]!, 10 + radius, 1e-10));
      assert.ok(nclose(1000 * side[k * 3 + 2]!, sign * 103, 1e-10));
      const ring: IAutoMovieMarkPolyline = line(`${name}/section/${k}`);
      assert.ok(ring.closed);
      const points: number[] = ring.points;
      assert.ok(points.length >= 12);
      for (let i: number = 0; i < points.length; i += 3) {
        const j: number = (i + 3) % points.length;
        const x: number = 1000 * points[i]! - 10;
        const z: number = 1000 * points[i + 2]! - sign * 103;
        assert.ok(nclose(1000 * points[i + 1]!, 40 * k, 1e-10));
        assert.ok(nclose(Math.hypot(x, z), radius, 1e-10));
        // Circle sagitta is maximal at the chord midpoint.
        const mid: number = Math.hypot(
          (x + 1000 * points[j]! - 10) / 2,
          (z + 1000 * points[j + 2]! - sign * 103) / 2,
        );
        assert.ok(radius - mid <= 0.05);
      }
    }
  }
});
