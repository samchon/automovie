import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inspectArchetypeModel } from "../../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeCarriage } from "./AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";
import { AutoMovieArchetypeChariot } from "./AutoMovieArchetypeChariot";
import { AutoMovieArchetypeHorseCart } from "./AutoMovieArchetypeHorseCart";
import { AutoMovieArchetypeLimber } from "./AutoMovieArchetypeLimber";
import { AutoMovieArchetypeRickshaw } from "./AutoMovieArchetypeRickshaw";
import { AutoMovieArchetypeShoppingTrolley } from "./AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWagon } from "./AutoMovieArchetypeWagon";
import { AutoMovieArchetypeWheelbarrow } from "./AutoMovieArchetypeWheelbarrow";

type Form = {
  name: string;
  kind: AutoMovieArchetypeCart.Kind;
  create: (params?: Record<string, unknown>, seed?: number) => ReturnType<typeof AutoMovieArchetypeCart.create>;
};

const FORMS: readonly Form[] = [
  { name: "carriage", kind: "carriage", create: AutoMovieArchetypeCarriage.create as Form["create"] },
  { name: "chariot", kind: "chariot", create: AutoMovieArchetypeChariot.create as Form["create"] },
  { name: "horse cart", kind: "cart", create: AutoMovieArchetypeHorseCart.create as Form["create"] },
  { name: "limber", kind: "limber", create: AutoMovieArchetypeLimber.create as Form["create"] },
  { name: "rickshaw", kind: "rickshaw", create: AutoMovieArchetypeRickshaw.create as Form["create"] },
  { name: "shopping trolley", kind: "trolley", create: AutoMovieArchetypeShoppingTrolley.create as Form["create"] },
  { name: "wagon", kind: "wagon", create: AutoMovieArchetypeWagon.create as Form["create"] },
  { name: "wheelbarrow", kind: "wheelbarrow", create: AutoMovieArchetypeWheelbarrow.create as Form["create"] },
];

describe("AutoMovieArchetypeCart forms", (): void => {
  for (const form of FORMS)
    test(`a ${form.name} selects its cart kind, keeps identity and satisfies the shared model laws`, (): void => {
      const direct = AutoMovieArchetypeCart.create(
        { kind: form.kind, id: "vehicle" },
        7,
      );
      const wrapped = form.create({ id: "vehicle" }, 7);
      assert.ok(direct.success && wrapped.success, JSON.stringify(wrapped));
      assert.equal(wrapped.value.id, "vehicle");
      assert.deepEqual(wrapped.value.parts, direct.value.parts);
      assert.deepEqual(wrapped.value.dimensions, direct.value.dimensions);
      assert.deepEqual(wrapped.value.affordances, direct.value.affordances);
      assert.deepEqual(inspectArchetypeModel(wrapped.value), []);
      const refused = form.create({ mass: -1 });
      assert.ok(!refused.success, `${form.name} accepts negative mass`);
      assert.ok(
        refused.errors.some(
          ({ axis, path }) => axis === "mass" || path.endsWith("mass"),
        ),
        JSON.stringify(refused.errors),
      );
      const placed = requireArchetypeFixture(wrapped);
      assert.ok(placed.masses !== null || placed.properties !== null);
    });
});
