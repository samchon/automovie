import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeCart } from "../../templates/vehicles/AutoMovieArchetypeCart";
import { asPartCase } from "./internal/asPartCase";
import { CART_INPUTS } from "./internal/CART_INPUTS";
import { CART_SPECIMENS } from "./internal/CART_SPECIMENS";
import { cartAnimal } from "./internal/cartAnimal";
import { requireStatedFaults } from "./internal/requireStatedFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function build(
  params: Omit<AutoMovieArchetypeCart.IHorseCartPartParams, "kind">,
  seed = 1,
) {
  return compiler.model.compile(asPartCase("cart", AutoMovieArchetypeCart.part({
    kind: "cart",
    ...CART_INPUTS.cart,
    ...(params.model === "dennettGig" ? CART_SPECIMENS.dennettGig : {}),
    ...params,
  }), { seed }));
}

function cart(params: Parameters<typeof build>[0]) {
  return requireArchetypeFixture(build(params));
}

function shaftPartsOf(model: ReturnType<typeof cart>): string[] {
  const ids = model.model.parts
    .filter(({ name }) => (name ?? "").endsWith("body-shaftLeft"))
    .map(({ id }) => id);
  assert.ok(ids.length > 0, "missing body-shaftLeft");
  return ids;
}

function shaft(model: ReturnType<typeof cart>): number {
  const reader = requireArchetypeFixture(
    compiler.model.prepare(model, { tables: ["extent"], sites: [] }),
  );
  const { min, max } = requireArchetypeFixture(reader.read({
    type: "extent", state: {}, parts: shaftPartsOf(model), along: { x: 0, y: 0, z: 1 },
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
      shaft(cart({ model: "dennettGig", clearance }));
    near(gig(0.45) - gig(0.3), 0.15);
  });

  test("follow the animal's buttock and its tugs each by itself", () => {
    const gig = (buttock: number, tug: number) =>
      cart({
        model: "dennettGig",
        animal: cartAnimal({ buttock: { z: -buttock }, leftTug: { z: -tug } }),
        clearance: 0.3,
      });
    const hitch = (model: ReturnType<typeof cart>) =>
      model.model.affordances.find(({ id }) => id === "coupling")!.frame.translation;
    const baseline = gig(1.72, 0.45);
    near(shaft(gig(1.82, 0.45)) - shaft(baseline), 0.1);
    near(hitch(baseline).z - hitch(gig(1.72, 0.5)).z, 0.05);
    near(hitch(baseline).y, 1.12);
  });

  test("lie beside the animal's barrel, whatever its height", (): void => {
    const fitted = (withersHeight: number, barrel: number) => {
      const publication = cart({
        model: "dennettGig",
        animal: cartAnimal({ leftTug: { x: barrel } }, withersHeight),
      });
      assert.equal(publication.model.dimensions["drawn/tugX"], barrel);
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      return requireArchetypeFixture(reader.read({
        type: "extent", state: {}, parts: shaftPartsOf(publication), along: { x: 1, y: 0, z: 0 },
      })).max;
    };
    near(fitted(1.75, 0.27) - fitted(1.6, 0.24), 0.03);
    near(fitted(1.75, 0.24), fitted(1.6, 0.24));
  });

  test("take only a read cart whose horses' range admits the height", (): void => {
    // The multi-use cart takes 58 to 67 in horses; the gig states no range.
    const tall = cartAnimal({}, 1.75);
    cart({ model: "multiUse", animal: cartAnimal({}, 1.6) });
    cart({ model: "dennettGig", animal: tall });
    const [fault, ...others] = requireStatedFaults(build({ model: "multiUse", animal: tall }));
    assert.deepEqual(others, []);
    assert.equal(fault!.value, 1.75);
    const range = fault!.feasible;
    assert.ok(range?.kind === "range");
    near(range.minimum!, 58 * AutoMovieArchetypeUnits.INCH);
    near(range.maximum!, 67 * AutoMovieArchetypeUnits.INCH);
  });

  test("rule out a read cart that the stated horse or gap contradicts", (): void => {
    const drawn = (params: Parameters<typeof build>[0]) =>
      requireArchetypeFixture(build(params, 1)).model.provenance.models["drawn/model"];
    assert.equal(drawn({}), "multiUse");
    // Its read shafts leave their own gap, and it takes no horse of 1.75 m.
    assert.equal(drawn({ clearance: 0.3 }), "dennettGig");
    assert.equal(drawn({ animal: cartAnimal({}, 1.75) }), "dennettGig");
  });

  test("cannot be stated for a cart whose shafts are read", (): void => {
    const faulty = build({ model: "multiUse", clearance: 0.3 });
    assert.deepEqual(
      requireStatedFaults(faulty).map(({ reason }) => reason),
      ["The shafts are as long as the animal to its buttock and the clearance behind it."],
    );
  });

  test("report the gap that read shafts leave behind the same horse", (): void => {
    const gap = (name: AutoMovieArchetypeCart.Shaft): number =>
      cart({ model: "multiUse", shaft: name }).model.dimensions[
        "drawn/clearance"
      ]!;
    near(gap("in93") - gap("in89"), 4 * AutoMovieArchetypeUnits.INCH);
  });

  test("tell by how much read shafts are too short for a longer animal", (): void => {
    const faulty = build({
      model: "multiUse",
      shaft: "in89",
      animal: cartAnimal({ buttock: { z: -2.4 } }),
    });
    const faults = requireStatedFaults(faulty);
    assert.deepEqual(
      faults.map(({ reason }) => reason),
      ["The shafts reach back past the animal's buttock."],
    );
    near(
      faulty.value!.model.dimensions["drawn/clearance"]!,
      89.5 * AutoMovieArchetypeUnits.INCH - 2.4,
    );
  });

  test("keep their read length for either of the multi-use cart's shafts", (): void => {
    for (const [name, inches] of [
      ["in89", 89.5],
      ["in93", 93.5],
    ] as const) {
      const built = cart({ model: "multiUse", shaft: name });
      near(built.model.dimensions["drawn/shaftLength"]!, inches * AutoMovieArchetypeUnits.INCH);
      near(shaft(built), built.model.dimensions["drawn/shaftLength"]!);
    }
  });

  test("omits rear swivel joints on a trolley when rearCastors is fixed", (): void => {
    const swivelling = requireArchetypeFixture(
      compiler.model.compile(
        asPartCase("trolley", AutoMovieArchetypeCart.part({ kind: "trolley", castor: "mm125" })),
      ),
    );
    const fixed = requireArchetypeFixture(
      compiler.model.compile(
        asPartCase("trolley", AutoMovieArchetypeCart.part({
          kind: "trolley",
          castor: "mm125",
          rearCastors: "fixed",
        })),
      ),
    );
    const swivels = (publication: typeof swivelling) =>
      requireArchetypeFixture(compiler.model.product(publication, { type: "joints" }))
        .filter(({ id }) => id.endsWith("Swivel"))
        .map(({ id }) => id);
    assert.equal(swivels(swivelling).length, 4);
    assert.equal(swivels(fixed).length, 2);
  });
});
