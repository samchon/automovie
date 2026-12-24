import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { readRunningGear } from "../../internal/test/archetypes/readRunningGear";
import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_INPUTS } from "./internal/CART_INPUTS";
import { CART_SPECIMENS } from "./internal/CART_SPECIMENS";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function cartOf(kind: AutoMovieArchetypeCart.Kind) {
  return AutoMovieArchetypeCart.create({ location: { file: "src/executable/cases/towedCart.test.ts", line: 13, column: 10 },
    kind, ...CART_INPUTS[kind], measurements: CART_SPECIMENS,
  }, 7);
}

function gear(input: ReturnType<typeof cartOf>) {
  const publication = requireArchetypeFixture(compiler.model.compile(input));
  return compiler.model.product(publication, { type: "runningGear" });
}

function pushedGear() {
  const trolley = cartOf("trolley");
  assert.equal(trolley.runningGear, undefined);
  return gear({ ...trolley, runningGear: cartOf("cart").runningGear });
}

/** What a gear that cannot be read lacks. */
function lacks(result: ReturnType<typeof gear>) {
  assert.ok(!result.success, "the gear is read whole");
  return result.errors;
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
    const cart = requireArchetypeFixture(compiler.model.compile(cartOf("cart")));
    const sheet = readRunningGear(compiler, cart);
    assert.equal(sheet.type, "towed");
    assert.deepEqual(sheet.coupling, cart.model.affordances.find(({ id }) => id === "coupling")!.frame.translation);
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
    const wagon = requireArchetypeFixture(compiler.model.compile(cartOf("wagon")));
    const sheet = readRunningGear(compiler, wagon);
    assert.equal(sheet.type, "towed");
    assert.deepEqual(
      sheet.wheels.map((wheel) => wheel.spin),
      ["rearLeftSpin", "rearRightSpin"],
    );
    const front = sheet.front;
    assert.ok(front !== undefined, "a wagon steers its front axle");
    assert.equal(front.turn, "frontAxle");
    assert.equal(front.lock, wagon.model.affordances.find(({ id }) => id === "frontAxle")!.travel);
    near(front.pivot.x, 0, "pivot across");
    assert.ok(front.pivot.z > sheet.axle.z, "the front axle is not ahead");
    assert.deepEqual(
      front.wheels.map((wheel) => wheel.spin),
      ["frontLeftSpin", "frontRightSpin"],
    );
    for (const wheel of front.wheels) near(wheel.radius, front.pivot.y, "radius");
  });

  test("reports a pushed kind, naming the coupling it lacks", (): void => {
    const result = pushedGear();
    const faults = lacks(result);
    assert.ok(
      faults.map((issue) => issue.value).includes("coupling"),
      faults.map((issue) => String(issue.value)).join(", "),
    );
  });

  test("reports a pushed kind's missing wheels beside its missing coupling", (): void => {
    const result = pushedGear();
    const faults = lacks(result);
    assert.deepEqual(
      faults.map((issue) => issue.value),
      ["coupling", "leftSpin", "rightSpin"],
    );
  });

  test("reports a wagon whose wheels share no transverse axle", (): void => {
    const wagon = cartOf("wagon");
    const result = gear({
      ...wagon,
      joints: wagon.joints!.map((joint) =>
        joint.id === "frontRightSpin" || joint.id === "rearRightSpin"
          ? { ...joint, at: { ...joint.at, axes: "model", offset: { z: 0.1 } } }
          : joint,
      ),
    });
    const faults = lacks(result);
    assert.deepEqual(
      faults.map((issue) => issue.segments.at(-1)),
      ["frontRightSpin", "rearRightSpin"],
    );
  });
});
