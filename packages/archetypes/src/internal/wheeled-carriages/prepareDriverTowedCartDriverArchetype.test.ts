import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { towedRideArchetype } from "../towing-geometry/towedRideArchetype";
import { prepareDriverTowedCartDriverArchetype } from "./prepareDriverTowedCartDriverArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { assertArchetypeRefused } from "../test/archetypes/assertArchetypeRefused";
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
type CartRide = AutoMovieArchetypeRide.ITowedRide<AutoMovieArchetypeCart.Affordance, AutoMovieArchetypeCart.Dimension>;
const RIDE: CartRide = requireArchetypeFixture(
  towedRideArchetype(LEADER, "coupling", CART, "coupling", { lines: LINES }),
);

test("moves the driver's carrier with the towed cart's placement", (): void => {
  const binding = prepareDriverTowedCartDriverArchetype(CART, RIDE);
  for (const t of [0, RIDE.duration / 2, RIDE.duration]) {
    const placement = RIDE.geometry(t).placement;
    near(binding.motion(t).position, placement.translation, `${t} s`);
  }
});

test("reads the seat and footboard at the towed cart's frames", (): void => {
  const withoutLines: CartRide = requireArchetypeFixture(
    towedRideArchetype(LEADER, "coupling", CART, "coupling"),
  );
  const binding = prepareDriverTowedCartDriverArchetype(CART, withoutLines);
  const t: number = withoutLines.duration / 2;
  for (const id of ["seat", "footboard"] satisfies AutoMovieArchetypeCart.Affordance[])
    near(requireArchetypeFixture(binding.point(id))(t, {}).translation, withoutLines.geometry(t).frame(id).translation, id);
});

test("refuses a contact the cart cannot have and a line grip on a tow without lines", (): void => {
  const binding = prepareDriverTowedCartDriverArchetype(CART, RIDE);
  assertArchetypeRefused(binding.point("mast"), { axis: "affordance", value: "mast" });
  const withoutLines: CartRide = requireArchetypeFixture(
    towedRideArchetype(LEADER, "coupling", CART, "coupling"),
  );
  const seated = prepareDriverTowedCartDriverArchetype(CART, withoutLines);
  assertArchetypeRefused(seated.point("leftLineGrip"), { axis: "lines", value: "line-left" });
  assertArchetypeRefused(seated.point("rightLineGrip"), { axis: "lines", value: "line-right" });
});
