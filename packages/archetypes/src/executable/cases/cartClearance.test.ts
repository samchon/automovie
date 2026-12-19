import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { readArchetypeMeasure } from "./internal/readArchetypeMeasure";

function cart(params: Omit<AutoMovieArchetypeCart.IParams, "kind">) {
  return requireArchetypeFixture(
    AutoMovieArchetypeCart.create({ kind: "cart", ...params }, 1),
  );
}

/** How long the built shaft is, along the cart. */
function shaft(model: ReturnType<typeof cart>): number {
  return readArchetypeMeasure(model, {
    type: "extent",
    parts: ["shaft-left"],
    along: "z",
  });
}

function near(actual: number, expected: number): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-9,
    `${actual}, ${expected} expected`,
  );
}

describe("a horse cart's shafts and its gap behind the horse", (): void => {
  test("reach farther by exactly the clearance added, where they are not read", (): void => {
    const gig = (clearance: number) =>
      shaft(cart({ model: "dennettGig", withersHeight: 1.6, clearance }));
    near(gig(0.45) - gig(0.3), 0.15);
  });

  test("fit a taller horse with a larger girth", (): void => {
    const girth = (withersHeight: number): number =>
      cart({ model: "dennettGig", withersHeight }).dimensions.girth!;
    assert.ok(girth(1.75) > girth(1.6), `${girth(1.75)}, ${girth(1.6)}`);
  });

  test("take only a read cart whose horses' range admits the height", (): void => {
    const models = (withersHeight: number): Set<string> => {
      const seen = new Set<string>();
      for (let seed: number = 0; seed < 40; ++seed)
        seen.add(
          requireArchetypeFixture(
            AutoMovieArchetypeCart.create(
              { kind: "cart", withersHeight },
              seed,
            ),
          ).provenance.models["model"]!,
        );
      return seen;
    };
    // The multi-use cart takes 58 to 67 in horses; the gig states no range.
    assert.deepEqual(models(1.6), new Set(["multiUse", "dennettGig"]));
    assert.deepEqual(models(1.75), new Set(["dennettGig"]));
  });

  test("cannot be stated for a cart whose shafts are read", (): void => {
    const refused = AutoMovieArchetypeCart.create(
      { kind: "cart", model: "multiUse", clearance: 0.3 },
      1,
    );
    assert.equal(refused.success, false);
    assert.deepEqual(
      refused.success ? [] : refused.errors!.map((error) => error.path),
      ["clearance"],
    );
  });

  test("report the gap that read shafts leave behind the same horse", (): void => {
    const gap = (name: AutoMovieArchetypeCart.Shaft): number =>
      cart({ model: "multiUse", shaft: name, withersHeight: 1.6 }).dimensions
        .clearance!;
    near(gap("in93") - gap("in89"), 4 * AutoMovieArchetypeUnits.INCH);
  });

  test("keep their read length for either of the multi-use cart's shafts", (): void => {
    for (const [name, inches] of [
      ["in89", 89.5],
      ["in93", 93.5],
    ] as const) {
      const built = cart({ model: "multiUse", shaft: name });
      near(built.dimensions.shaftLength!, inches * AutoMovieArchetypeUnits.INCH);
      near(shaft(built), built.dimensions.shaftLength!);
    }
  });
});
