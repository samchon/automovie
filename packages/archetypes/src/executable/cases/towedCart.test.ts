import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

function cartOf(kind: AutoMovieArchetypeCart.Kind) {
  return requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind }));
}

function near(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-9,
    `${label}: ${actual}, ${expected} expected`,
  );
}

/** What a team reads to tow a cart: its coupling, axles and wheels. */
describe("a cart's running gear", (): void => {
  test("trails a two-wheeled cart from its coupling on one axle whose wheels roll on their radius", (): void => {
    const cart = cartOf("cart");
    const sheet = requireArchetypeFixture(AutoMovieArchetypeCart.towed(cart));
    assert.equal(sheet.type, "towed");
    assert.deepEqual(sheet.coupling, cart.affordance("coupling").frame.translation);
    near(sheet.axle.x, 0, "axle across");
    near(sheet.axle.z, 0, "axle along");
    assert.deepEqual(
      sheet.wheels.map((wheel) => wheel.spin),
      ["leftSpin", "rightSpin"],
    );
    for (const wheel of sheet.wheels) near(wheel.radius, sheet.axle.y, "radius");
    assert.equal(sheet.front, undefined);
  });

  test("gives a wagon a front axle that turns within its lock, ahead of the rear one", (): void => {
    const wagon = cartOf("wagon");
    const sheet = requireArchetypeFixture(AutoMovieArchetypeCart.towed(wagon));
    assert.deepEqual(
      sheet.wheels.map((wheel) => wheel.spin),
      ["rearLeftSpin", "rearRightSpin"],
    );
    const front = sheet.front;
    assert.ok(front !== undefined, "a wagon steers its front axle");
    assert.equal(front.turn, "frontAxle");
    assert.equal(front.lock, wagon.affordance("frontAxle").travel);
    near(front.pivot.x, 0, "pivot across");
    assert.ok(front.pivot.z > sheet.axle.z, "the front axle is not ahead");
    assert.deepEqual(
      front.wheels.map((wheel) => wheel.spin),
      ["frontLeftSpin", "frontRightSpin"],
    );
    for (const wheel of front.wheels) near(wheel.radius, front.pivot.y, "radius");
  });

  test("refuses a pushed kind, naming the coupling it lacks", (): void => {
    const result = AutoMovieArchetypeCart.towed(cartOf("trolley"));
    assert.ok(!result.success);
    assert.ok(
      result.errors.map((issue) => issue.value).includes("coupling"),
      result.errors.map((issue) => String(issue.value)).join(", "),
    );
  });

  test("reports a pushed kind's missing wheels beside its missing coupling", (): void => {
    const result = AutoMovieArchetypeCart.towed(cartOf("trolley"));
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map((issue) => issue.value),
      ["coupling", "leftSpin", "rightSpin"],
    );
  });

  test("refuses a reposed wagon whose wheels share no transverse axle", (): void => {
    const wagon = cartOf("wagon");
    const skewed = wagon.affordances.map((contact) =>
      contact.id === "frontRightSpin" || contact.id === "rearRightSpin"
        ? {
            ...contact.frame,
            translation: {
              ...contact.frame.translation,
              z: contact.frame.translation.z + 0.1,
            },
          }
        : contact.frame,
    );
    const result = AutoMovieArchetypeCart.towed(
      wagon.reposed([...wagon.parts], skewed),
    );
    assert.ok(!result.success, "a skewed axle is admitted");
    assert.deepEqual(
      result.errors.map((issue) => issue.path),
      ["frontRightSpin", "rearRightSpin"],
    );
  });
});
