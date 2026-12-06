import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareApproachAbeam } from "./prepareApproachAbeam";

function near(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert.ok(actual !== undefined, "no waypoint");
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} against ${JSON.stringify(expected)}`,
  );
}

const FROM: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const TO: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };

test("passes a near point abeam on the side away from it", () => {
  const abeam: ReturnType<typeof prepareApproachAbeam> = prepareApproachAbeam(0.5);
  // A leg along +Z: a point 0.2 m to its +X side is passed 0.5 m on the -X
  // side of the point, and one to its -X side 0.5 m on the +X side.
  near(abeam(FROM, TO, { x: 0.2, y: 0, z: 2 }), { x: -0.3, y: 0, z: 2 });
  near(abeam(FROM, TO, { x: -0.1, y: 0, z: 1 }), { x: 0.4, y: 0, z: 1 });
});

test("passes a point on the leg itself to one fixed side", () => {
  near(prepareApproachAbeam(0.5)(FROM, TO, { x: 0, y: 0, z: 3 }), { x: 0.5, y: 0, z: 3 });
});

test("adds none for a clear point, one beyond the leg or a leg of no length", () => {
  const abeam: ReturnType<typeof prepareApproachAbeam> = prepareApproachAbeam(0.5);
  assert.equal(abeam(FROM, TO, { x: 0.5, y: 0, z: 2 }), undefined);
  assert.equal(abeam(FROM, TO, { x: 0.1, y: 0, z: -0.2 }), undefined);
  assert.equal(abeam(FROM, TO, { x: 0.1, y: 0, z: 4.2 }), undefined);
  assert.equal(abeam(FROM, FROM, { x: 0, y: 0, z: 0 }), undefined);
});
