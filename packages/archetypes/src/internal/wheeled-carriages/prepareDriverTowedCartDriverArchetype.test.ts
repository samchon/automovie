import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { isArchetypeError } from "../seeded-parameters/isArchetypeError";
import { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { towedRideArchetype } from "../towing-geometry/towedRideArchetype";
import { prepareDriverTowedCartDriverArchetype } from "./prepareDriverTowedCartDriverArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-9,
    `${label}: ${JSON.stringify(actual)}, ${JSON.stringify(expected)} expected`,
  );
}

// A cart drawn 12 m straight from rest, towing a second cart by its coupling.
const CART = requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind: "cart" }));
const LEADER = readArchetypeOperation(AutoMovieArchetypeRide.along(requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind: "cart" })), {
  start: { x: 0, z: 0, heading: 0 },
  startSpeed: 0,
  cruise: 2,
  endSpeed: 0,
  acceleration: 1,
  deceleration: 1,
  legs: [{ kind: "straight", length: 12 }],
}));
const RIDE = towedRideArchetype(LEADER, "coupling", CART, "coupling");

test("moves the driver's carrier with the towed cart's placement", (): void => {
  const binding = prepareDriverTowedCartDriverArchetype(CART, RIDE);
  for (const t of [0, RIDE.duration / 2, RIDE.duration]) {
    const placement = RIDE.geometry(t).placement;
    near(binding.motion(t).position, placement.translation, `${t} s`);
  }
});

test("reads the seat and footboard at the towed cart's frames", (): void => {
  const binding = prepareDriverTowedCartDriverArchetype(CART, RIDE);
  const t: number = RIDE.duration / 2;
  for (const id of ["seat", "footboard"] satisfies AutoMovieArchetypeCart.Affordance[])
    near(binding.point(id)(t, {}).translation, RIDE.geometry(t).frame(id).translation, id);
});

test("refuses a contact the cart cannot have and a line grip on a tow without lines", (): void => {
  const binding = prepareDriverTowedCartDriverArchetype(CART, RIDE);
  assert.throws(() => binding.point("mast")(0, {}), RangeError);
  assert.throws(
    () => binding.point("leftLineGrip")(0, {}),
    (error: unknown): boolean => isArchetypeError(error) && error.axis === "lines",
  );
});
