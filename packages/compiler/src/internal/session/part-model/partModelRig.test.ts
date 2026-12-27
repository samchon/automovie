import { nclose } from "@automovie/config";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartModel,
} from "@automovie/interface";
import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";

/** A block of one matter, stated as a part. */
const block = (material: string): IAutoMoviePartModel => ({
  type: "part-model",
  id: "block",
  root: {
    part: {
      type: "leaf",
      element: {
        shape: { type: "box", width: 0.2, height: 0.1, depth: 0.3 },
        material,
        weight: { type: "density", kgPerM3: 1000 },
      },
      ports: {},
    },
  },
});

test("the matter of a part rubs, sounds and scrapes as the same matter of a declared model does", (): void => {
  const made = AutoMovieGeometryModel.assemblePart({ id: "block", root: block("steel").root });
  assert.ok(made.success, JSON.stringify(made));
  const rig = AutoMovieKinematicsRigMaking.partModel(made.value);
  assert.ok(rig.success, JSON.stringify(rig));
  const steel = rig.value.materials?.find(({ id }) => id === "steel");
  assert.ok(steel);
  // Dry steel on steel holds at 0.6 and slides at 0.3 in the table of OpenStax.
  assert.ok(nclose(steel.friction!, 0.6, 1e-12));
  assert.ok(nclose(steel.sliding!, 0.3, 1e-12));

  const declared: IAutoMovieModelDeclaration = {
    type: "model",
    id: "ingot",
    name: "Ingot",
    draw: { family: "ingot", units: {} },
    physics: { material: "steel" },
    parts: [{ id: "body", mass: 6, shape: { type: "box", width: 0.2, height: 0.1, depth: 0.3 } }],
  };
  using compiler = new AutoMovieCompiler();
  assert.ok(compiler.replace([declared]).success);
  assert.ok(compiler.parts.replace([block("steel")]).success);
  const [part, model] = [
    compiler.model.product({ type: "reference", target: "part-model", id: "block" }, { type: "substances" }),
    compiler.model.product("ingot", { type: "substances" }),
  ];
  assert.ok(part.success && model.success, JSON.stringify([part, model]));
  assert.deepEqual(part.value.steel, model.value.steel);
  assert.equal(steel.acoustic, model.value.steel!.acoustic);
  assert.equal(steel.scraping, model.value.steel!.scraping?.power);
});

test("a matter that nobody measured has its name and no invented friction", (): void => {
  const made = AutoMovieGeometryModel.assemblePart({ id: "block", root: block("moonrock").root });
  assert.ok(made.value !== null, JSON.stringify(made));
  const rock = AutoMovieKinematicsRigMaking.partModel(made.value).value.materials?.find(({ id }) => id === "moonrock");
  assert.deepEqual(rock, { id: "moonrock" });
});
