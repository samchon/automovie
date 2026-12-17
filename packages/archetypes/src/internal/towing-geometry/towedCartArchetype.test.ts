import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import { towedCartArchetype } from "./towedCartArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

describe("towedCartArchetype", (): void => {
  test("trails a two-wheeled cart from its coupling on one axle whose wheels roll on their radius", (): void => {
    const cart: AutoMovieArchetype<AutoMovieArchetypeCart.Affordance, AutoMovieArchetypeCart.Dimension> = requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind: "cart" }));
    const sheet: NonNullable<ReturnType<typeof towedCartArchetype>["value"]> = requireArchetypeFixture(towedCartArchetype(cart));
    assert.deepEqual(sheet.coupling, cart.affordance("coupling").frame.translation);
    near(sheet.axle.x, 0);
    near(sheet.axle.z, 0);
    for (const wheel of sheet.wheels) near(wheel.radius, sheet.axle.y);
    assert.equal(sheet.front, undefined);
  });

  test("gives a wagon a turning front axle with its lock and wheels", (): void => {
    const wagon: AutoMovieArchetype<AutoMovieArchetypeCart.Affordance, AutoMovieArchetypeCart.Dimension> = requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind: "wagon" }));
    const sheet: NonNullable<ReturnType<typeof towedCartArchetype>["value"]> = requireArchetypeFixture(towedCartArchetype(wagon));
    const front = sheet.front;
    assert.ok(front !== undefined, "a wagon steers its front axle");
    assert.equal(front.lock, wagon.affordance("frontAxle").travel);
    near(front.pivot.x, 0);
    assert.ok(front.pivot.z > sheet.axle.z);
    for (const wheel of front.wheels) near(wheel.radius, front.pivot.y);
  });
});
