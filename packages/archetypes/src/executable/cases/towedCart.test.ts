import type { IAutoMovieModelPlace, IAutoMovieRigJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_INPUTS } from "./internal/CART_INPUTS";

const fixture = openPartFixture({
  cart: AutoMovieArchetypeCart.part({ kind: "cart", ...CART_INPUTS.cart }),
  wagon: AutoMovieArchetypeCart.part({ kind: "wagon", ...CART_INPUTS.wagon }),
  trolley: AutoMovieArchetypeCart.part({ kind: "trolley", ...CART_INPUTS.trolley }),
});
afterAll(() => fixture.close());

function affordancesOf(kind: "cart" | "wagon" | "trolley"): readonly IAutoMovieModelPlace[] {
  return requireArchetypeFixture(
    fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: kind },
      { type: "affordances" },
    ),
  );
}

function jointsOf(kind: "cart" | "wagon" | "trolley"): readonly IAutoMovieRigJoint[] {
  const rig = requireArchetypeFixture(
    fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: kind },
      { type: "statedRig" },
    ),
  );
  return rig?.joints ?? [];
}

function wheelOf(kind: "cart" | "wagon", spin: string): {
  x: number;
  y: number;
  z: number;
  radius: number;
} {
  const ahead = fixture.port(kind, `${spin}Mark`).at;
  const behind = fixture.port(kind, `${spin}Mark`, { [spin]: 180 }).at;
  return {
    x: (ahead[0] + behind[0]) / 2,
    y: (ahead[1] + behind[1]) / 2,
    z: (ahead[2] + behind[2]) / 2,
    radius: (ahead[2] - behind[2]) / 2,
  };
}

function near(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-9,
    `${label}: ${actual}, ${expected} expected`,
  );
}

/** What a team tows a cart by: its coupling, its axles and its wheels. */
describe("a drawn cart's coupling and wheels", (): void => {
  test("trail a two-wheeled cart behind its coupling on one axle, a radius above the ground", (): void => {
    const coupling = affordancesOf("cart").find((site) => site.id === "coupling");
    assert.ok(coupling !== undefined, "missing site coupling");
    assert.ok(coupling.frame.translation.z > 0, "the coupling is ahead");
    const left = wheelOf("cart", "leftSpin");
    const right = wheelOf("cart", "rightSpin");
    near(left.x, -right.x, "symmetric track");
    assert.ok(left.x > 0, "left wheel at +X");
    for (const [id, wheel] of [["leftSpin", left], ["rightSpin", right]] as const) {
      near(wheel.y, wheel.radius, `${id} height`);
      near(wheel.z, 0, `${id} along`);
    }
  });

  test("give a wagon a front axle that turns a wheelbase ahead of the rear one", (): void => {
    const pivot = jointsOf("wagon").find((joint) => /frontAxle/.test(joint.id))?.frame.translation;
    assert.ok(pivot !== undefined, "missing joint frontAxle");
    near(pivot.x, 0, "pivot across");
    assert.ok(pivot.z > 0, "pivot ahead of rear axle");
    for (const id of ["rearLeftSpin", "rearRightSpin"]) {
      const wheel = wheelOf("wagon", id);
      near(wheel.y, wheel.radius, `${id} height`);
      near(wheel.z, 0, `${id} along`);
    }
    for (const id of ["frontLeftSpin", "frontRightSpin"]) {
      const wheel = wheelOf("wagon", id);
      near(wheel.y, wheel.radius, `${id} height`);
      near(wheel.z, pivot.z, `${id} along`);
    }
  });

  test("are absent from a trolley, which is pushed", (): void => {
    const siteIds: string[] = affordancesOf("trolley").map(({ id }) => id);
    const jointIds: string[] = jointsOf("trolley").map(({ id }) => id);
    assert.ok(!siteIds.includes("coupling") && !jointIds.includes("leftSpin"));
  });
});
