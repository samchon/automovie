import type { IAutoMovieProjectile, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareBallisticProjectileKinematics } from "./prepareBallisticProjectileKinematics";
import { prepareProjectileDragFlight } from "./prepareProjectileDragFlight";
import { prepareProjectileDragSearch } from "./prepareProjectileDragSearch";

describe("prepareBallisticProjectileKinematics", () => {
  it("reads the closed-form centre and velocity independently on the launch clock", () => {
    const reader = prepareBallisticProjectileKinematics(LAUNCH);
    assert.deepEqual(reader.velocity(2), { x: 2, y: -6, z: 4 });
    assert.deepEqual(reader.position(0.5), { x: 2, y: 3.5, z: 5 });
    assert.deepEqual(reader.state(0), {
      position: { x: 1, y: 3, z: 3 },
      velocity: { x: 2, y: 2, z: 4 },
    });
  });
});

describe("prepareProjectileDragSearch", () => {
  it("binds the unrestricted launch, retaining a readable continuation after the search", () => {
    const launch: IAutoMovieProjectile = {
      ...LAUNCH,
      drag: { coefficient: 0, area: 1, mass: 2 },
    };
    const flight = prepareProjectileDragFlight(launch);
    const span = prepareProjectileDragSearch({ ...launch, flight }, 0.5);
    assert(span !== undefined);
    assertNear(span.flight.at(0.5).position, { x: 2, y: 3.5, z: 5 });
    assertNear(span.finish(0.5).at(1).position, { x: 3, y: 3, z: 7 });
    assertNear(flight.at(0).position, LAUNCH.origin);
    assert.equal(
      prepareProjectileDragSearch(
        { ...launch, flight: prepareProjectileDragFlight(launch, 0.5) },
        0.5,
      ),
      undefined,
    );
  });
});

const LAUNCH: IAutoMovieProjectile = {
  origin: { x: 1, y: 3, z: 3 },
  velocity: { x: 2, y: 2, z: 4 },
  gravity: { x: 0, y: -4, z: 0 },
};

function assertNear(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert(Math.abs(actual.x - expected.x) < 1e-12);
  assert(Math.abs(actual.y - expected.y) < 1e-12);
  assert(Math.abs(actual.z - expected.z) < 1e-12);
}
