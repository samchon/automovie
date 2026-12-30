import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieArchetypePaint } from "../../index";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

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
    const before = readPartProducts(compiler, harp);
    assert.deepEqual(before.errors, []);
    const coats = {
      pillar: "#102030",
      foot: { color: "#405060", roughness: 0.2 },
    };
    const painted = AutoMovieArchetypePaint.apply(harp, coats);
    assert.deepEqual(painted.coats, coats);
    assert.deepEqual(painted.parts, harp.parts);
    const after = readPartProducts(compiler, painted);
    assert.deepEqual(after.errors, []);
    assert.equal(after.looks?.pillar?.color, "#102030");
    assert.equal(after.looks?.foot?.color, "#405060");
    assert.equal(after.looks?.foot?.roughness, 0.2);
    assert.equal(before.looks?.neck?.color, "#9a7752");
    assert.deepEqual(after.looks?.neck, before.looks?.neck);
    assert.deepEqual(after.solids, before.solids);
    assert.equal(
      requireArchetypeFixture(compiler.model.compile(painted)).model.properties!.mass,
      requireArchetypeFixture(compiler.model.compile(harp)).model.properties!.mass,
    );
  });

  test("successive coats keep earlier fields and leave the original declaration intact", () => {
    const original = structuredClone(harp);
    const before = readPartProducts(compiler, harp);
    assert.ok(before.weight);
    const coats = {
      pillar: { roughness: 0.35, color: "#998877", opacity: 0.6 },
      foot: "#445566",
      neck: "#112233",
    };
    const first = AutoMovieArchetypePaint.apply(harp, structuredClone(coats));
    const second = AutoMovieArchetypePaint.apply(first, {
      pillar: "#334455",
      foot: { roughness: 0.15 },
    });
    assert.deepEqual(second.coats, {
      pillar: { color: "#334455", roughness: 0.35, opacity: 0.6 },
      foot: { color: "#445566", roughness: 0.15 },
      neck: "#112233",
    });
    const result = readPartProducts(compiler, second);
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.looks?.pillar, { color: "#334455", roughness: 0.35, opacity: 0.6 });
    assert.equal(result.looks?.foot?.color, "#445566");
    assert.equal(result.looks?.foot?.roughness, 0.15);
    assert.equal(result.looks?.neck?.color, "#112233");
    assert.deepEqual(first.coats, coats);
    assert.deepEqual(harp, original);
    assert.equal(second.physics?.mass, 36);
    assert.deepEqual(result.weight, before.weight);
    assert.deepEqual(result.masses, before.masses);
  });

  test("reports every part the model does not have and still paints the others", (): void => {
    const before = readPartProducts(compiler, harp);
    assert.ok(before.weight);
    const painted = AutoMovieArchetypePaint.apply(harp, {
      pillar: "#102030",
      wing: "#ffffff",
      tail: "#ffffff",
    });
    assert.deepEqual(painted.coats, { pillar: "#102030", wing: "#ffffff", tail: "#ffffff" });
    const result = readPartProducts(compiler, painted);
    assert.deepEqual(
      result.errors.map(({ path, value }) => [path.split(".").slice(-2).join("."), value]),
      [["coats.tail", "tail"], ["coats.wing", "wing"]],
    );
    assert.equal(result.looks?.pillar?.color, "#102030");
    assert.equal(painted.physics?.mass, 36);
    assert.deepEqual(result.weight, before.weight);
    assert.deepEqual(result.masses, before.masses);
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
  assert.equal(painted.coats?.absent, "#aa0000");
  const after = readPartProducts(compiler, painted);
  assert.deepEqual(after.errors.map(({ path, value }) => [path.split(".").slice(-2).join("."), value]),
    [["coats.absent", "absent"]]);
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
  assert.deepEqual(painted.coats, { pillar: { opacity: 1.5 } });
  const bad = readPartProducts(compiler, painted);
  assert.ok(bad.errors.some(({ path, value }) => path.endsWith(".opacity") && value === 1.5),
    JSON.stringify(bad.errors));
  assert.deepEqual(bad.solids, readPartProducts(compiler, pair).solids);
});

test("reports an invalid color without losing a valid coat on another part", () => {
  const painted = AutoMovieArchetypePaint.apply(pair, { pillar: "invalid", foot: "#654321" });
  assert.deepEqual(painted.coats, { pillar: "invalid", foot: "#654321" });
  const bad = readPartProducts(compiler, painted);
  assert.ok(bad.errors.some(({ path, value }) => path.endsWith(".color") && value === "invalid"),
    JSON.stringify(bad.errors));
  assert.equal(bad.looks?.foot?.color, "#654321");
  assert.deepEqual(bad.solids, readPartProducts(compiler, pair).solids);
});
