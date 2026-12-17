import assert from "node:assert/strict";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { test } from "vitest";
import type {
  IAutoMovieEnvironmentModule,
  IAutoMovieModel,
  IAutoMovieTrackedRide,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { coasterCarEnvironmentRideArchetype } from "./coasterCarEnvironmentRideArchetype";
import { createTrackedPath } from "./createTrackedPath";
import { createTrackedRide } from "./createTrackedRide";

const IDENTITY: IAutoMovieTransform = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };

/** The ride's occurrence at a frame; it looks up no other item. */
function context(frame: IAutoMovieTransform): IAutoMovieEnvironmentModule.IContext {
  return {
    id: "ride",
    seed: undefined,
    frame,
    anchor: (name: string) => {
      throw new Error(`no anchor ${name}`);
    },
  };
}

/** A straight 10 m track along +Z with the car at its start. */
function ride(overrides: Partial<IAutoMovieTrackedRide> = {}): IAutoMovieTrackedRide {
  return {
    path: requireArchetypeFixture(createTrackedPath({ points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 }] })),
    car: coasterCarEnvironmentRideArchetype("car"),
    boarding: "boarding",
    rest: 0,
    stops: { start: 0 },
    ...overrides,
  };
}

function near(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert.ok(actual !== undefined && Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12, JSON.stringify(actual));
}

test("stands the car on the placed track at its rest distance", (): void => {
  const contribution = requireArchetypeFixture(createTrackedRide(ride({ rest: 4 }))(context({ ...IDENTITY, translation: { x: 3, y: 0, z: 0 } })));
  near(contribution.set?.find(({ node }) => node === "ride/carrier")?.position, { x: 3, y: 0, z: 4 });
});

test("anchors each stop at its boarding threshold and walks one platform beside it", (): void => {
  const car: IAutoMovieModel = coasterCarEnvironmentRideArchetype("car");
  const boarding = car.affordances?.find(({ id }) => id === "boarding");
  assert.ok(boarding !== undefined);
  const contribution = requireArchetypeFixture(createTrackedRide(ride())(context(IDENTITY)));
  near(contribution.anchors?.["stops/start"]?.translation, boarding.frame.translation);
  near(contribution.anchors?.["carrier/boarding"]?.translation, boarding.frame.translation);
  assert.deepEqual(contribution.spaces?.[0]?.walkable, ["ride/stops/start"]);
});

test("shares one platform between a closed loop's start and end stops", (): void => {
  const loop = requireArchetypeFixture(createTrackedPath({ points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 }, { x: 10, y: 0, z: 10 }, { x: 10, y: 0, z: 0 }], closed: true }));
  const contribution = requireArchetypeFixture(createTrackedRide(
    ride({ path: loop, stops: { start: 0, finish: loop.length } }),
  )(context(IDENTITY)));
  assert.deepEqual(contribution.spaces?.[0]?.walkable, ["ride/stops/start"]);
  assert.deepEqual(contribution.anchors?.["stops/finish"], contribution.anchors?.["stops/start"]);
});
