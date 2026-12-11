import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { towedCartArchetype } from "./towedCartArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

describe("towedCartArchetype", (): void => {
  test("trails a two-wheeled cart from its coupling on one axle whose wheels roll on their radius", (): void => {
    const cart = requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind: "cart" }));
    const sheet = towedCartArchetype(cart);
    assert.equal(sheet.type, "towed");
    const coupling = cart.affordance("coupling").frame.translation;
    assert.deepEqual(sheet.coupling, coupling);
    assert.notEqual(sheet.coupling, coupling);
    near(sheet.axle.x, 0);
    near(sheet.axle.z, 0);
    assert.deepEqual(
      sheet.wheels.map((wheel) => wheel.spin),
      ["leftSpin", "rightSpin"],
    );
    for (const wheel of sheet.wheels) near(wheel.radius, sheet.axle.y);
    assert.equal(sheet.front, undefined);
  });

  test("gives a wagon a turning front axle with its lock and wheels", (): void => {
    const wagon = requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind: "wagon" }));
    const sheet = towedCartArchetype(wagon);
    assert.deepEqual(
      sheet.wheels.map((wheel) => wheel.spin),
      ["rearLeftSpin", "rearRightSpin"],
    );
    const front = sheet.front;
    assert.ok(front !== undefined, "a wagon steers its front axle");
    assert.equal(front.turn, "frontAxle");
    assert.equal(front.lock, wagon.affordance("frontAxle").travel);
    near(front.pivot.x, 0);
    assert.ok(front.pivot.z > sheet.axle.z);
    assert.deepEqual(
      front.wheels.map((wheel) => wheel.spin),
      ["frontLeftSpin", "frontRightSpin"],
    );
    for (const wheel of front.wheels) near(wheel.radius, front.pivot.y);
    const pitched = wagon.affordances.some((site) => site.id === "drawbarPitch");
    assert.equal(front.pitch, pitched ? "drawbarPitch" : undefined);
  });

  test("refuses a pushed kind, which has no coupling", (): void => {
    assert.throws(
      () => towedCartArchetype(requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind: "trolley" }))),
      (error: unknown) => error instanceof AutoMovieArchetypeRefusal && error.axis === "affordance",
    );
  });
});
