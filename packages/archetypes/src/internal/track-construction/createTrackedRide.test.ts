import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieEnvironmentModule, IAutoMovieTrackedRide, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { coasterCarEnvironmentRideArchetype } from "./coasterCarEnvironmentRideArchetype";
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

/** A straight 10 m track along +Z with a stop at its start. */
function ride(rest: number): IAutoMovieTrackedRide {
  return {
    path: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 }] },
    car: coasterCarEnvironmentRideArchetype("car"),
    boarding: "boarding",
    rest,
    stops: { start: 0 },
  };
}

function near(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert.ok(actual !== undefined && Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12, JSON.stringify(actual));
}

test("stands the car on the placed track at its rest distance", (): void => {
  const contribution = requireArchetypeFixture(createTrackedRide(ride(4))(context({ ...IDENTITY, translation: { x: 3, y: 0, z: 0 } })));
  near(contribution.set?.find(({ node }) => node === "ride/carrier")?.position, { x: 3, y: 0, z: 4 });
});

test("anchors each stop at its boarding threshold and walks one platform beside it", (): void => {
  const boarding = coasterCarEnvironmentRideArchetype("car").affordance("boarding");
  const contribution = requireArchetypeFixture(createTrackedRide(ride(0))(context(IDENTITY)));
  near(contribution.anchors?.["stops/start"]?.translation, boarding.frame.translation);
  near(contribution.anchors?.["carrier/boarding"]?.translation, boarding.frame.translation);
  assert.deepEqual(contribution.spaces?.[0]?.walkable, ["ride/stops/start"]);
});
