import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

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
const LINES: AutoMovieArchetypeRide.ILine[] = ["left", "right"].map(
  (side: string): AutoMovieArchetypeRide.ILine => ({
    id: `line-${side}`,
    radius: AutoMovieArchetypeCart.LINE / 2,
    points: [
      { type: "leader", leader: { type: "affordance", affordance: "coupling" } },
      { type: "trailer", trailer: { type: "affordance", affordance: `${side}LineEnd` } },
    ],
  }),
);
const RIDE = towedRideArchetype(LEADER, "coupling", CART, "coupling", { lines: LINES });

test("moves the driver's carrier with the towed cart's placement", (): void => {
  const binding = requireArchetypeFixture(prepareDriverTowedCartDriverArchetype(CART, RIDE));
  for (const t of [0, RIDE.duration / 2, RIDE.duration]) {
    const placement = RIDE.geometry(t).placement;
    near(binding.motion(t).position, placement.translation, `${t} s`);
  }
});

test("reads the seat and footboard at the towed cart's frames", (): void => {
  const binding = requireArchetypeFixture(prepareDriverTowedCartDriverArchetype(CART, RIDE));
  const t: number = RIDE.duration / 2;
  for (const id of ["seat", "footboard"] satisfies AutoMovieArchetypeCart.Affordance[])
    near(binding.point(id)(t, {}).translation, RIDE.geometry(t).frame(id).translation, id);
});

test("refuses a contact the cart cannot have and a line grip on a tow without lines", (): void => {
  const binding = requireArchetypeFixture(prepareDriverTowedCartDriverArchetype(CART, RIDE));
  assert.throws(() => binding.point("mast")(0, {}), RangeError);
  const withoutLines = towedRideArchetype(LEADER, "coupling", CART, "coupling");
  const refused = prepareDriverTowedCartDriverArchetype(CART, withoutLines);
  assert.equal(refused.success, false);
  assert.equal(refused.value, null);
  assert.deepEqual(refused.errors.map(({ axis, value }) => ({ axis, value })), [
    { axis: "lines", value: "line-left" },
    { axis: "lines", value: "line-right" },
  ]);
});
