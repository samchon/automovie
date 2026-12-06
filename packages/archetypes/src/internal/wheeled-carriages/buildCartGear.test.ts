import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { buildCartGear } from "./buildCartGear";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

function nearVector(actual: IAutoMovieVector3, x: number, y: number, z: number): void {
  near(actual.x, x);
  near(actual.y, y);
  near(actual.z, z);
}

describe("buildCartGear", (): void => {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeCart.Affordance, AutoMovieArchetypeCart.Dimension>({
    id: "wagon",
    name: "wagon",
    material: "wood",
    draw: new AutoMovieArchetypeDrawSession("cart", AutoMovieArchetypeCart.UNITS, undefined),
  });
  // 1.2 m rear and 0.8 m front wheels 2 m apart; a 2.5 m pole dropping to a 0.7 m tip.
  buildCartGear(
    builder,
    { wheelbase: 2, frontWheelDiameter: 0.8, wheelDiameter: 1.2 },
    { track: 1.4, pole: 2.5, tip: 0.7, lock: 30, spokes: [8, 12] },
  );
  const wagon = builder.build(400);

  test("rolls the rear pair under the origin and the front pair a wheelbase ahead", (): void => {
    nearVector(wagon.affordance("rearLeftSpin").frame.translation, 0.7, 0.6, 0);
    nearVector(wagon.affordance("frontLeftSpin").frame.translation, 0.7, 0.4, 2);
    assert.equal(wagon.affordance("frontLeftSpin").rides, "frontAxle");
    assert.equal(wagon.affordance("rearLeftSpin").rides, undefined);
  });

  test("steers the front axle on its lock about its middle", (): void => {
    const axle: IAutoMovieAffordance = wagon.affordance("frontAxle");
    assert.equal(axle.kind, "wheel");
    nearVector(axle.frame.translation, 0, 0.4, 2);
    assert.equal(axle.travel, 30);
    assert.deepEqual(axle.parts, ["front-axle"]);
  });

  test("hooks the coupling at the pole's tip, the pole's length from the front axle", (): void => {
    const coupling: IAutoMovieAffordance = wagon.affordance("coupling");
    nearVector(coupling.frame.translation, 0, 0.7, 2 + Math.sqrt(2.5 ** 2 - 0.3 ** 2));
    assert.equal(coupling.rides, "drawbarPitch");
    const pitch: IAutoMovieAffordance = wagon.affordance("drawbarPitch");
    assert.equal(pitch.rides, "frontAxle");
    assert.deepEqual(pitch.parts, ["pole"]);
  });
});
