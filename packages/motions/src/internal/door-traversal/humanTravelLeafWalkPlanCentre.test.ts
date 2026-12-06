import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanTravelLeafWalkPlanCentre } from "./humanTravelLeafWalkPlanCentre";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} against ${JSON.stringify(expected)}`,
  );
}

/** A point turned `degrees` about +Y around a centre, as the walk plan turns. */
function turn(point: IAutoMovieVector3, centre: IAutoMovieVector3, degrees: number): IAutoMovieVector3 {
  const r: number = (degrees * Math.PI) / 180;
  const c: number = Math.cos(r);
  const s: number = Math.sin(r);
  const x: number = point.x - centre.x;
  const z: number = point.z - centre.z;
  return { x: centre.x + c * x + s * z, y: point.y, z: centre.z - s * x + c * z };
}

test("finds the centre a turn carries one point onto another about", () => {
  const centre: IAutoMovieVector3 = { x: 0.4, y: 0, z: -1.2 };
  const from: IAutoMovieVector3 = { x: 1.5, y: 0.9, z: 0.3 };
  for (const degrees of [90, -45, 170, 12]) {
    const to: IAutoMovieVector3 = turn(from, centre, degrees);
    near(humanTravelLeafWalkPlanCentre(from, to, degrees), { ...centre, y: from.y });
  }
});

test("puts a half turn's centre midway between its ends", () => {
  near(
    humanTravelLeafWalkPlanCentre({ x: 2, y: 0, z: 0 }, { x: 0, y: 0, z: 4 }, 180),
    { x: 1, y: 0, z: 2 },
  );
});
