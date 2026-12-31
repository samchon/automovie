import {
  AutoMovieArchetypeCrab,
  AutoMovieArchetypeFrog,
  AutoMovieArchetypeJellyfish,
  AutoMovieArchetypeMyriapod,
  AutoMovieArchetypeSpider,
  AutoMovieArchetypeSquid,
} from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { withStageCompiler } from "../../../internal/test/staging/withStageCompiler";
import { partModel } from "./partModel";
import { placeBeast } from "./placeBeast";
import { requireFixture } from "./places/requireFixture";

for (const [kind, size, mass, specimen] of [
  ["crab", 0.15, 0.35, () => AutoMovieArchetypeCrab.part({ width: 0.15, massKg: 0.35 })],
  ["frog", 0.09, 0.06, () => AutoMovieArchetypeFrog.part({ length: 0.09, massKg: 0.06 })],
  ["spider", 0.06, 0.03, () => AutoMovieArchetypeSpider.part({ length: 0.06, massKg: 0.03 })],
  ["myriapod", 0.18, 0.02, () => AutoMovieArchetypeMyriapod.part({ length: 0.18, massKg: 0.02 })],
  ["squid", 0.25, 0.45, () => AutoMovieArchetypeSquid.part({
    mantleLength: 0.25, mantleDiameter: 0.07, finSpan: 0.16,
    armLength: 0.1, tentacleLength: 0.2, massKg: 0.45,
  })],
  ["jellyfish", 0.24, 0.5, () => AutoMovieArchetypeJellyfish.part({
    bellDiameter: 0.24, bellHeight: 0.1, bellWall: 0.012, tentacleLength: 0.3, massKg: 0.5,
  })],
] as const)
  test(`the staged ${kind} uses the same specimen for its body and its way`, () => {
    const compiler = new AutoMovieCompiler();
    try {
      const { animal, size: stagedSize } = withStageCompiler(compiler, () =>
        placeBeast(kind, { at: (length) => {
          assert.equal(length, size);
          return { x: length, y: 0, z: 0 };
        } }),
      );
      assert.equal(stagedSize, size);
      const { declaration, body } = animal;
      assert.ok(declaration.type === "part-model");
      assert.deepEqual(declaration, partModel(kind, specimen()));
      assert.deepEqual(body.rig, { type: "reference", target: "part-model", id: kind });
      const properties = requireFixture(compiler.model.product(declaration, { type: "properties" }));
      assert.ok(properties && Math.abs(properties.mass - mass) <= 1e-9, kind);
      const joints = requireFixture(compiler.model.product(declaration, { type: "joints" }));
      assert.ok(joints.length > 0, kind);
    } finally {
      compiler.close();
    }
  });
