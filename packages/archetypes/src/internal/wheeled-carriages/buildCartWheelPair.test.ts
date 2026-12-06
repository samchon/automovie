import type { IAutoMovieAffordance, IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { buildCartWheelPair } from "./buildCartWheelPair";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

describe("buildCartWheelPair", (): void => {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeCart.Affordance, AutoMovieArchetypeCart.Dimension>({
    id: "cart",
    name: "cart",
    material: "wood",
    draw: new AutoMovieArchetypeDrawSession("cart", AutoMovieArchetypeCart.UNITS, undefined),
  });
  // A 1.4 m track of 0.5 m wheels with eight spokes, its axle at station -0.2.
  const turning: string[] = buildCartWheelPair(builder, {
    track: 1.4,
    radius: 0.5,
    spokes: 8,
    z: -0.2,
    prefix: "rear-",
    spins: ["rearLeftSpin", "rearRightSpin"],
  });
  const cart = builder.build(100);

  test("returns the axle as the one part turning with it that no knob binds", (): void => {
    assert.deepEqual(turning, ["rear-axle"]);
  });

  test("spins each wheel and half its spokes, each spoke a full diameter, on a knob at its hub", (): void => {
    for (const [id, side, sign] of [["rearLeftSpin", "left", 1], ["rearRightSpin", "right", -1]] satisfies [AutoMovieArchetypeCart.Affordance, string, number][]) {
      const knob: IAutoMovieAffordance = cart.affordance(id);
      assert.equal(knob.kind, "knob");
      assert.equal(knob.travel, 360);
      near(knob.frame.translation.x, sign * 0.7);
      near(knob.frame.translation.y, 0.5);
      near(knob.frame.translation.z, -0.2);
      near(AutoMovieArchetypeFrame.axis(knob.frame, "y").x, 1);
      assert.deepEqual(knob.parts, [
        `rear-wheel-${side}`,
        ...[0, 1, 2, 3].map((n: number): string => `rear-spoke-${side}-${n}`),
      ]);
    }
  });

  test("centres each wheel its radius over the ground at the track's half", (): void => {
    for (const [side, sign] of [["left", 1], ["right", -1]] satisfies [string, number][]) {
      const wheel: IAutoMovieModelPart | undefined = cart.parts.find(
        (part: IAutoMovieModelPart): boolean => part.id === `rear-wheel-${side}`,
      );
      assert.ok(wheel !== undefined && wheel.transform !== null, "the wheel is placed");
      near(wheel.transform.translation.x, sign * 0.7);
      near(wheel.transform.translation.y, 0.5);
      near(wheel.transform.translation.z, -0.2);
    }
  });
});
