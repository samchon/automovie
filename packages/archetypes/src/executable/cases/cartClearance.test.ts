import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_INPUTS } from "./internal/CART_INPUTS";
import { CART_SPECIMENS } from "./internal/CART_SPECIMENS";
import { requireStatedFaults } from "./internal/requireStatedFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function build(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind" | "location">,
  seed = 1,
) {
  return compiler.model.compile(AutoMovieArchetypeCart.create({ location: { file: "src/executable/cases/cartClearance.test.ts", line: 17, column: 33 },
    kind: "cart",
    ...CART_INPUTS.cart,
    measurements: CART_SPECIMENS,
    ...params,
  }, seed));
}

function cart(params: Parameters<typeof build>[0]) {
  return requireArchetypeFixture(build(params));
}

function shaft(model: ReturnType<typeof cart>): number {
  const reader = requireArchetypeFixture(
    compiler.model.prepare(model, { tables: ["extent"], sites: [] }),
  );
  const { min, max } = requireArchetypeFixture(reader.read({
    type: "extent", state: {}, parts: ["shaft-left"], along: { x: 0, y: 0, z: 1 },
  }));
  return max - min;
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

  test("fits independent shoulder-to-buttock and harness measurements", () => {
    const gig = (buttockLength: number, saddleBehind: number) =>
      cart({ model: "dennettGig", buttockLength, saddleBehind, clearance: 0.3 });
    const hitch = (model: ReturnType<typeof cart>) =>
      model.model.affordances.find(({ id }) => id === "coupling")!.frame.translation;
    const baseline = gig(1.72, 0.45);
    near(shaft(gig(1.82, 0.45)) - shaft(baseline), 0.1);
    near(hitch(baseline).z - hitch(gig(1.72, 0.5)).z, 0.05);
    near(hitch(baseline).y, CART_INPUTS.cart.tugHeight);
  });

  test("fits the measured girth independently of withers height", (): void => {
    const fitted = (withersHeight: number, girth: number) => {
      const publication = cart({ model: "dennettGig", withersHeight, girth });
      assert.equal(publication.model.dimensions.girth, girth);
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      return requireArchetypeFixture(reader.read({
        type: "extent", state: {}, parts: ["shaft-left"], along: { x: 1, y: 0, z: 0 },
      })).max;
    };
    assert.ok(fitted(1.75, 2.04) > fitted(1.6, 1.9));
    near(fitted(1.75, 1.9), fitted(1.6, 1.9));
  });

  test("take only a read cart whose horses' range admits the height", (): void => {
    const models = (withersHeight: number): Set<string> => {
      const seen = new Set<string>();
      for (let seed: number = 0; seed < 40; ++seed)
        seen.add(
          requireArchetypeFixture(
            build({ withersHeight }, seed),
          ).model.provenance.models["model"]!,
        );
      return seen;
    };
    // The multi-use cart takes 58 to 67 in horses; the gig states no range.
    assert.deepEqual(models(1.6), new Set(["multiUse", "dennettGig"]));
    assert.deepEqual(models(1.75), new Set(["dennettGig"]));
  });

  test("cannot be stated for a cart whose shafts are read", (): void => {
    const faulty = build({ model: "multiUse", clearance: 0.3 });
    assert.deepEqual(
      requireStatedFaults(faulty).map(({ segments }) => segments.at(-1)),
      ["clearance"],
    );
  });

  test("report the gap that read shafts leave behind the same horse", (): void => {
    const gap = (name: AutoMovieArchetypeCart.Shaft): number =>
      cart({ model: "multiUse", shaft: name, withersHeight: 1.6 }).model.dimensions
        .clearance!;
    near(gap("in93") - gap("in89"), 4 * AutoMovieArchetypeUnits.INCH);
  });

  test("keep their read length for either of the multi-use cart's shafts", (): void => {
    for (const [name, inches] of [
      ["in89", 89.5],
      ["in93", 93.5],
    ] as const) {
      const built = cart({ model: "multiUse", shaft: name });
      near(built.model.dimensions.shaftLength!, inches * AutoMovieArchetypeUnits.INCH);
      near(shaft(built), built.model.dimensions.shaftLength!);
    }
  });
});
