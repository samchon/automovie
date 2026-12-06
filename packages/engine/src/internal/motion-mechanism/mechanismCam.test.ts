import type { IAutoMovieJointCoupling } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { FILM_REFINEMENT_ANGLE } from "../film-tolerance/FILM_REFINEMENT_ANGLE";
import { mechanismCam } from "./mechanismCam";

describe("mechanismCam", () => {
  const interpolate = (points: readonly IAutoMovieJointCoupling.IPoint[], degrees: number): number => {
    const index: number = points.findIndex((point) => point.leader >= degrees);
    if (points[index]!.leader === degrees) return points[index]!.follower;
    const a = points[index - 1]!;
    const b = points[index]!;
    return a.follower + ((degrees - a.leader) / (b.leader - a.leader)) * (b.follower - a.follower);
  };

  test("keeps a linear lift as its two end knots", () => {
    const table = mechanismCam("cam", (degrees: number): number => degrees / 360, 1e-6);
    assert.equal(table.type, "table");
    assert.equal(table.leader, "cam");
    assert.deepEqual(table.points, [
      { leader: 0, follower: 0 },
      { leader: 360, follower: 1 },
    ]);
  });

  test("interpolates a harmonic lift within tolerance at every grid angle", () => {
    const lift = (degrees: number): number => 0.01 * (1 - Math.cos((degrees * Math.PI) / 180));
    const tolerance: number = 1e-5;
    const table = mechanismCam("cam", lift, tolerance);
    assert.equal(table.points[0]!.leader, 0);
    assert.equal(table.points[table.points.length - 1]!.leader, 360);
    const count: number = Math.round(360 / FILM_REFINEMENT_ANGLE) + 1;
    assert.ok(table.points.length > 2 && table.points.length < count);
    for (let i: number = 0; i < count; ++i) {
      const degrees: number = (360 * i) / (count - 1);
      assert.ok(Math.abs(interpolate(table.points, degrees) - lift(degrees)) <= tolerance * (1 + 1e-9), `${degrees}`);
    }
  });
});
