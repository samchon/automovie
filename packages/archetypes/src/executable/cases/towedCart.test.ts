import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelPublication } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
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

function modelOf(kind: AutoMovieArchetypeCart.Kind): IAutoMovieModelPublication.IRest {
  return requireArchetypeFixture(compiler.model.compile(cartOf(kind))).model;
}

function siteOf(model: IAutoMovieModelPublication.IRest, id: string) {
  const site = model.affordances.find((candidate) => candidate.id === id);
  assert.ok(site !== undefined, `missing site ${id}`);
  return site;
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
    const cart = modelOf("cart");
    assert.ok(siteOf(cart, "coupling").frame.translation.z > 0, "the coupling is ahead");
    for (const [id, sign] of [["leftSpin", 1], ["rightSpin", -1]] as const) {
      const { x, y, z } = siteOf(cart, id).frame.translation;
      near(x, (sign * cart.dimensions.track!) / 2, `${id} across`);
      near(y, cart.dimensions.wheelDiameter! / 2, `${id} height`);
      near(z, 0, `${id} along`);
    }
  });

  test("give a wagon a front axle that turns a wheelbase ahead of the rear one", (): void => {
    const wagon = modelOf("wagon");
    const { wheelbase, wheelDiameter, frontWheelDiameter } = wagon.dimensions;
    const pivot = siteOf(wagon, "frontAxle").frame.translation;
    near(pivot.x, 0, "pivot across");
    near(pivot.z, wheelbase!, "pivot along");
    for (const id of ["rearLeftSpin", "rearRightSpin"]) {
      const { y, z } = siteOf(wagon, id).frame.translation;
      near(y, wheelDiameter! / 2, `${id} height`);
      near(z, 0, `${id} along`);
    }
    for (const id of ["frontLeftSpin", "frontRightSpin"]) {
      const { y, z } = siteOf(wagon, id).frame.translation;
      near(y, frontWheelDiameter! / 2, `${id} height`);
      near(z, wheelbase!, `${id} along`);
    }
  });

  test("are absent from a trolley, which is pushed", (): void => {
    const ids: string[] = modelOf("trolley").affordances.map(({ id }) => id);
    assert.ok(!ids.includes("coupling") && !ids.includes("leftSpin"));
  });
});
