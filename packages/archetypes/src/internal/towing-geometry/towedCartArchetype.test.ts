import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { towedCartArchetype } from "./towedCartArchetype";

describe("towedCartArchetype", (): void => {
  test("gives a wagon a turning front axle ahead of its rear one, and a cart none", (): void => {
    const sheetOf = (kind: "cart" | "wagon") =>
      requireArchetypeFixture(
        towedCartArchetype(
          requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind })),
        ),
      );
    assert.equal(sheetOf("cart").front, undefined);
    const wagon = sheetOf("wagon");
    assert.ok(wagon.front !== undefined, "a wagon steers its front axle");
    assert.ok(wagon.front.pivot.z > wagon.axle.z);
  });
});
