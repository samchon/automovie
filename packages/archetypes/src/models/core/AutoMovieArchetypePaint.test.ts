import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePaint } from "./AutoMovieArchetypePaint";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const harp: IAutoMovieModelDeclaration<string, string> = {
  type: "model",
  id: "harp-paint-fixture",
  name: "harp",
  draw: { family: "harp", units: {} },
  parts: [
    {
      id: "pillar",
      shape: { type: "box", width: 0.1, height: 1.6, depth: 0.1 },
      color: "#8b6b4a",
      roughness: 0.45,
    },
    {
      id: "foot",
      shape: { type: "box", width: 0.45, height: 0.12, depth: 0.9 },
      color: "#705438",
      roughness: 0.5,
    },
    {
      id: "neck",
      shape: { type: "box", width: 0.08, height: 0.14, depth: 0.8 },
      color: "#9a7752",
      roughness: 0.4,
    },
  ],
  physics: {
    mass: 36,
    material: "wood",
  },
};

describe("AutoMovieArchetypePaint", (): void => {
  test("paints the parts named and leaves the rest and the weight as they were", (): void => {
    const painted = AutoMovieArchetypePaint.apply(harp, {
      pillar: "#102030",
      foot: { color: "#405060", roughness: 0.2 },
    });
    assert.ok(painted.success);
    const part = (id: string) => painted.value.parts.find((one) => one.id === id)!;
    assert.equal(part("pillar").color, "#102030");
    assert.equal(part("foot").color, "#405060");
    assert.equal(part("foot").roughness, 0.2);
    assert.deepEqual(
      part("neck"),
      harp.parts.find(({ id }) => id === "neck"),
    );
    assert.equal(
      requireArchetypeFixture(compiler.model.compile(painted.value)).model.properties!.mass,
      requireArchetypeFixture(compiler.model.compile(harp)).model.properties!.mass,
    );
  });

  test("reports every part the model does not have and still paints the others", (): void => {
    const painted = AutoMovieArchetypePaint.apply(harp, {
      pillar: "#102030",
      wing: "#ffffff",
      tail: "#ffffff",
    });
    assert.ok(!painted.success);
    assert.deepEqual(
      painted.errors.map(({ value }) => value),
      ["wing", "tail"],
    );
    assert.equal(painted.value.parts.find(({ id }) => id === "pillar")!.color, "#102030");
  });
});
