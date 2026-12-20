import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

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

import { CART_INPUTS } from "../../../executable/cases/internal/CART_INPUTS";
import { CART_SPECIMENS } from "../../../executable/cases/internal/CART_SPECIMENS";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

type Form = {
  name: string;
  kind: AutoMovieArchetypeCart.Kind;
  create: (params: { location: IAutoMovieCompilerLocation; id?: string; mass?: number }, seed?: number) => ReturnType<typeof AutoMovieArchetypeCart.create>;
};

const FORMS: readonly Form[] = [
  { name: "carriage", kind: "carriage", create: AutoMovieArchetypeCarriage.create },
  { name: "chariot", kind: "chariot", create: AutoMovieArchetypeChariot.create },
  { name: "horse cart", kind: "cart", create: AutoMovieArchetypeHorseCart.create },
  { name: "limber", kind: "limber", create: AutoMovieArchetypeLimber.create },
  { name: "rickshaw", kind: "rickshaw", create: AutoMovieArchetypeRickshaw.create },
  { name: "shopping trolley", kind: "trolley", create: AutoMovieArchetypeShoppingTrolley.create },
  { name: "wagon", kind: "wagon", create: AutoMovieArchetypeWagon.create },
  { name: "wheelbarrow", kind: "wheelbarrow", create: AutoMovieArchetypeWheelbarrow.create },
];

describe("AutoMovieArchetypeCart forms", (): void => {
  for (const form of FORMS)
    test(`a ${form.name} selects its cart kind, keeps identity and satisfies the shared model laws`, (): void => {
      const params = {
        id: "vehicle",
        ...CART_INPUTS[form.kind],
        measurements: CART_SPECIMENS,
      };
      const direct = compiler.model.compile(
        AutoMovieArchetypeCart.create({ location: { file: "src/models/vehicles/land/AutoMovieArchetypeCart.test.ts", line: 49, column: 9 },  kind: form.kind, ...params }, 7),
      );
      const wrapped = compiler.model.compile(form.create({ location: { file: "src/models/vehicles/land/AutoMovieArchetypeCart.test.ts", line: 51, column: 46 },  ...params }, 7));      assert.ok(direct.success && wrapped.success, JSON.stringify(wrapped));
      assert.equal(wrapped.value.model.id, "vehicle");
      assert.deepEqual(wrapped.value.model.parts, direct.value.model.parts);
      assert.deepEqual(wrapped.value.model.dimensions, direct.value.model.dimensions);
      assert.deepEqual(wrapped.value.model.affordances, direct.value.model.affordances);
      assert.deepEqual(inspectArchetypeModel(compiler, wrapped.value), []);
      const refused = compiler.model.compile(form.create({ location: { file: "src/models/vehicles/land/AutoMovieArchetypeCart.test.ts", line: 57, column: 46 },  ...params, mass: -1 }, 7));
      assert.ok(!refused.success, `${form.name} accepts negative mass`);
      assert.ok(
        refused.errors.some(
          ({ segments }) => segments.at(-1) === "mass",
        ),
        JSON.stringify(refused.errors),
      );
      const placed = requireArchetypeFixture(wrapped).model;
      assert.ok(placed.masses !== null || placed.properties !== null);
    });
});
