import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartAssembly, IAutoMoviePartCoat, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieArchetypeLocalFrame, AutoMovieArchetypePart } from "../../index";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const originPort = AutoMovieArchetypeLocalFrame.port(
  AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
  "base",
);

function boxLeaf(
  width: number,
  height: number,
  depth: number,
  color: string,
  roughness: number,
): IAutoMoviePartUse {
  return AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width, height, depth },
        material: "wood",
        color,
        roughness,
        weight: { type: "allocated", density: 600 },
      },
      ports: { base: originPort },
    }),
  );
}

function applyCoats(
  base: IAutoMoviePartUse,
  incoming: Readonly<Record<string, string | IAutoMoviePartCoat>>,
): IAutoMoviePartUse {
  const merged: Record<string, string | IAutoMoviePartCoat> = { ...base.coats };
  for (const [key, value] of Object.entries(incoming)) {
    const prev = merged[key];
    const next = AutoMovieArchetypePart.coat(value);
    merged[key] = prev === undefined
      ? next
      : { ...AutoMovieArchetypePart.coat(prev), ...next };
  }
  return AutoMovieArchetypePart.use(base.part, { ...base, coats: merged });
}

const harp: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
  base: "pillar",
  uses: {
    pillar: boxLeaf(0.1, 1.6, 0.1, "#8b6b4a", 0.45),
    foot: boxLeaf(0.45, 0.12, 0.9, "#705438", 0.5),
    neck: boxLeaf(0.08, 0.14, 0.8, "#9a7752", 0.4),
  },
  joins: {
    foot: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("pillar", "base"),
      AutoMovieArchetypePart.ref("foot", "base"),
    ),
    neck: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("pillar", "base"),
      AutoMovieArchetypePart.ref("neck", "base"),
    ),
  },
  totalKg: 36,
});

const harpUse: IAutoMoviePartUse = AutoMovieArchetypePart.use(harp);

describe("AutoMovieArchetypePart.coat", (): void => {
  test("paints the parts named and leaves the rest and the weight as they were", (): void => {
    const before = readPartProducts(compiler, harpUse);
    assert.deepEqual(before.errors, []);
    const coats = {
      pillar: "#102030",
      foot: { color: "#405060", roughness: 0.2 },
    };
    const painted = AutoMovieArchetypePart.use(harp, { coats });
    assert.deepEqual(painted.coats, coats);
    const after = readPartProducts(compiler, painted);
    assert.deepEqual(after.errors, []);
    assert.equal(after.looks?.["pillar:pillar"]?.color, "#102030");
    assert.equal(after.looks?.["foot:foot"]?.color, "#405060");
    assert.equal(after.looks?.["foot:foot"]?.roughness, 0.2);
    assert.equal(before.looks?.["neck:neck"]?.color, "#9a7752");
    assert.deepEqual(after.looks?.["neck:neck"], before.looks?.["neck:neck"]);
    assert.deepEqual(after.solids, before.solids);
    assert.equal(after.weight?.mass, before.weight?.mass);
  });

  test("successive coats keep earlier fields and leave the original declaration intact", () => {
    const original = structuredClone(harpUse);
    const before = readPartProducts(compiler, harpUse);
    assert.ok(before.weight);
    const coats = {
      pillar: { roughness: 0.35, color: "#998877", opacity: 0.6 },
      foot: "#445566",
      neck: "#112233",
    };
    const first = applyCoats(harpUse, structuredClone(coats));
    const second = applyCoats(first, {
      pillar: "#334455",
      foot: { roughness: 0.15 },
    });
    assert.deepEqual(second.coats, {
      pillar: { color: "#334455", roughness: 0.35, opacity: 0.6 },
      foot: { color: "#445566", roughness: 0.15 },
      neck: { color: "#112233" },
    });
    const result = readPartProducts(compiler, second);
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.looks?.["pillar:pillar"], { color: "#334455", roughness: 0.35, opacity: 0.6 });
    assert.equal(result.looks?.["foot:foot"]?.color, "#445566");
    assert.equal(result.looks?.["foot:foot"]?.roughness, 0.15);
    assert.equal(result.looks?.["neck:neck"]?.color, "#112233");
    assert.deepEqual(harpUse, original);
    assert.deepEqual(result.weight, before.weight);
    assert.deepEqual(result.masses, before.masses);
  });

  test("reports every part the model does not have and still paints the others", (): void => {
    const before = readPartProducts(compiler, harpUse);
    assert.ok(before.weight);
    const painted = AutoMovieArchetypePart.use(harp, {
      coats: {
        pillar: "#102030",
        wing: "#ffffff",
        tail: "#ffffff",
      },
    });
    const result = readPartProducts(compiler, painted);
    assert.deepEqual(
      result.errors.map(({ path, value }) => [path.split(".").slice(-2).join("."), value]),
      [["coats.tail", "tail"], ["coats.wing", "wing"]],
    );
    assert.equal(result.looks?.["pillar:pillar"]?.color, "#102030");
    assert.deepEqual(result.weight, before.weight);
    assert.deepEqual(result.masses, before.masses);
  });
});

const pair: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
  base: "foot",
  uses: {
    foot: boxLeaf(0.45, 0.12, 0.9, "#705438", 0.5),
    pillar: AutoMovieArchetypePart.repeat(
      boxLeaf(0.1, 1.6, 0.1, "#8b6b4a", 0.45),
      [
        { key: "0", frame: { type: "turns", xyz: [-0.2, 0, 0], turns: [] } },
        { key: "1", frame: { type: "turns", xyz: [0.2, 0, 0], turns: [] } },
      ],
    ),
  },
  joins: {},
  totalKg: 36,
});

test("one translucent coat reaches both repeated pillars without changing their solids", () => {
  const before = readPartProducts(compiler, pair);
  assert.deepEqual(before.errors, []);
  const painted = AutoMovieArchetypePart.use(pair, {
    coats: {
      pillar: { color: "#123456", opacity: 0.25 },
      absent: "#aa0000",
    },
  });
  const after = readPartProducts(compiler, painted);
  assert.deepEqual(
    after.errors.map(({ path, value }) => [path.split(".").slice(-2).join("."), value]),
    [["coats.absent", "absent"]],
  );
  for (const id of ["pillar[0]:pillar", "pillar[1]:pillar"]) {
    assert.deepEqual(after.looks?.[id], { color: "#123456", opacity: 0.25, roughness: 0.45 });
    assert.equal(before.looks?.[id]?.color, "#8b6b4a");
  }
  assert.deepEqual(after.looks?.["foot:foot"], before.looks?.["foot:foot"]);
  assert.deepEqual(after.solids, before.solids);
  assert.deepEqual(after.weight, before.weight);
});

test("reports out-of-range opacity on a repeated part and keeps its shape", () => {
  const painted = AutoMovieArchetypePart.use(pair, {
    coats: { pillar: { opacity: 1.5 } },
  });
  const bad = readPartProducts(compiler, painted);
  assert.ok(bad.errors.some(({ path, value }) => path.endsWith(".opacity") && value === 1.5),
    JSON.stringify(bad.errors));
  assert.deepEqual(bad.solids, readPartProducts(compiler, pair).solids);
});

test("reports an invalid color without losing a valid coat on another part", () => {
  const painted = AutoMovieArchetypePart.use(pair, {
    coats: { pillar: "invalid", foot: "#654321" },
  });
  const bad = readPartProducts(compiler, painted);
  assert.ok(bad.errors.some(({ path, value }) => path.endsWith(".color") && value === "invalid"),
    JSON.stringify(bad.errors));
  assert.equal(bad.looks?.["foot:foot"]?.color, "#654321");
  assert.deepEqual(bad.solids, readPartProducts(compiler, pair).solids);
});
