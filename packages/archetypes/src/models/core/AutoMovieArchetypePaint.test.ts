import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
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

const pair: IAutoMovieModelDeclaration<string, string> = {
  ...harp,
  repeats: [{
    parts: ["pillar"], at: { part: null }, count: 2,
    course: { type: "line", along: "x", length: 0.4, align: "center" },
  }],
};

test("one translucent coat reaches both repeated pillars without changing their solids", () => {
  const before = readPartProducts(compiler, pair);
  assert.deepEqual(before.errors, []);
  const painted = AutoMovieArchetypePaint.apply(pair, {
    pillar: { color: "#123456", opacity: 0.25 }, absent: "#aa0000",
  });
  assert.ok(!painted.success);
  assert.deepEqual(painted.errors.map(({ path, value }) => [path, value]), [["coats.absent", "absent"]]);
  const after = readPartProducts(compiler, painted.value);
  assert.deepEqual(after.errors, []);
  for (const id of ["pillar-0", "pillar-1"]) {
    assert.deepEqual(after.looks?.[id], { color: "#123456", opacity: 0.25, roughness: 0.45 });
    assert.equal(before.looks?.[id]?.color, "#8b6b4a");
  }
  assert.deepEqual(after.looks?.foot, before.looks?.foot);
  assert.deepEqual(after.solids, before.solids);
  assert.deepEqual(after.weight, before.weight);
});

test("reports out-of-range opacity on a repeated part and keeps its shape", () => {
  const painted = AutoMovieArchetypePaint.apply(pair, { pillar: { opacity: 1.5 } });
  assert.ok(painted.success);
  const bad = readPartProducts(compiler, painted.value);
  assert.ok(bad.errors.some(({ path, value }) => path.endsWith(".opacity") && value === 1.5),
    JSON.stringify(bad.errors));
  assert.deepEqual(bad.solids, readPartProducts(compiler, pair).solids);
});

test("reports an invalid color without losing a valid coat on another part", () => {
  const painted = AutoMovieArchetypePaint.apply(pair, { pillar: "invalid", foot: "#654321" });
  assert.ok(painted.success);
  const bad = readPartProducts(compiler, painted.value);
  assert.ok(bad.errors.some(({ path, value }) => path.endsWith(".color") && value === "invalid"),
    JSON.stringify(bad.errors));
  assert.equal(bad.looks?.foot?.color, "#654321");
  assert.deepEqual(bad.solids, readPartProducts(compiler, pair).solids);
});
