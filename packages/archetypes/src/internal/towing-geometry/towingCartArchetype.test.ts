import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { towingCartArchetype } from "./towingCartArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

describe("towingCartArchetype", (): void => {
  test("rests a two-wheeled cart on its one axle, under the origin at its wheels' height", (): void => {
    const cart = requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind: "cart" }));
    const support = towingCartArchetype(cart);
    assert.equal(support.kind, "singleAxle");
    if (support.kind !== "singleAxle") return;
    near(support.axle.x, 0);
    near(support.axle.z, 0);
    near(support.axle.y, cart.affordance("leftSpin").frame.translation.y);
  });

  test("grounds a wagon on its rear axle and steers it by its front axle's pivot", (): void => {
    const wagon = requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind: "wagon" }));
    const support = towingCartArchetype(wagon);
    assert.equal(support.kind, "fixedGround");
    if (support.kind !== "fixedGround") return;
    near(support.axle.x, 0);
    near(support.axle.z, 0);
    const pivot = wagon.affordance("frontAxle").frame.translation;
    assert.deepEqual(support.front.pivot, pivot);
    assert.notEqual(support.front.pivot, pivot);
    assert.equal(support.front.turn, "frontAxle");
    assert.equal(support.pitch, "drawbarPitch");
    // The front axle lies ahead of the rear one along +Z.
    assert.ok(pivot.z > 0);
  });

  test("refuses a pushed kind, which has no drawn axle", (): void => {
    assert.throws(
      () => towingCartArchetype(requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind: "trolley" }))),
      (error: unknown) => error instanceof AutoMovieArchetypeRefusal && error.axis === "affordance",
    );
  });
});
