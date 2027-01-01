import { AutoMovieCompiler } from "@automovie/compiler";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { readObjects } from "../../internal/test/parts/readObjects";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeDrawbridge } from "./AutoMovieArchetypeDrawbridge";

test("Hinged timber drawbridge deck with heel, toe and corner contacts composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeDrawbridge.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "leaf", "top", "heel", "toe", "leftCorner", "rightCorner"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["leaf", "top", "heel", "toe", "leftCorner", "rightCorner"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of ["leaf"] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Hinged timber drawbridge deck with heel, toe and corner contacts preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeDrawbridge.part({ length: { dimension: "length" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"length"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeDrawbridge.part({ length: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeDrawbridge.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("Drawbridge way joins authored ends over the leaf with default name and joint", () => {
  const way = AutoMovieArchetypeDrawbridge.way({ from: ["gate"], to: ["far"], height: 2.2, direction: "from-to" });
  assert.equal(way.id, "top");
  assert.deepEqual(way.from, ["gate"]);
  assert.deepEqual(way.to, ["far"]);
  assert.deepEqual(way.points, ["heel", "top", "toe"]);
  assert.deepEqual(way.joints, ["leaf"]);
  assert.equal(way.height, 2.2);
  assert.equal(way.direction, "from-to");
  const named = AutoMovieArchetypeDrawbridge.way({ id: "bridge", from: ["a"], to: ["b", "upper"] });
  assert.equal(named.id, "bridge");
  assert.equal(named.height, undefined);
  const faulty = AutoMovieArchetypeDrawbridge.way({ from: ["a"], to: ["b"], height: -1 });
  assert.equal(faulty.height, -1, "invalid height is not repaired");
});

test("Drawbridge declares a plank-gap constraint keeping planks non-overlapping", () => {
  const bridge = AutoMovieArchetypeDrawbridge.part({ length: 4.25, pin: 0.25, build: { planks: 8, joint: 0.5 } });
  assert.ok(bridge.draw?.constraints?.some(({ reason }) => typeof reason === "string" && reason.includes("plank gap")));
});

test("one hinge carries the whole one-based plank course", () => {
  const bridge = AutoMovieArchetypeDrawbridge.part({ build: { planks: 7 } });
  const leaf = bridge.uses.leaf!.part;
  assert.ok(leaf.type === "assembly");
  const deck = leaf.uses.planks!.part;
  assert.ok(deck.type === "assembly");
  assert.deepEqual(leaf.joins.planks!.to, { use: "planks", name: "origin" });
  assert.equal(deck.uses.plank!.course?.first, 1);
  assert.equal(deck.uses.plank!.course?.count, 7);
  readObjects({ bridge }, ({ site }) => {
    const toe = site("bridge", "toe").at;
    const hinge = site("bridge", "leaf");
    const raised = site("bridge", "leaf", { leaf: 30 });
    assert.ok(raised.at.every((value, i) => Math.abs(value - hinge.at[i]!) < 1e-9));
    assert.ok(Math.abs(raised.along[1] - 0.5) < 1e-9);
    assert.deepEqual(site("bridge", "leaf", { leaf: 0 }), hinge);
    assert.ok(site("bridge", "toe", { leaf: 30 }).at[1] > toe[1]);
    assert.deepEqual(site("bridge", "toe", { leaf: 0 }).at, toe);
  });
});

test("the scene exposes the leaf site alongside its distinct joint", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const bridge = AutoMovieArchetypeDrawbridge.part();
    const raised = readPartProducts(compiler, bridge, { leaf: 30 });
    assert.deepEqual(raised.errors, []);
    assert.equal(raised.controls?.leaf, 30);
    assert.ok(raised.ports?.leaf);
    const raw = raised.sites?.filter(({ id }) => id === "leaf");
    assert.equal(raw?.length, 1);
    assert.equal(raw![0]!.rides, "leaf");
    const scene = requireArchetypeFixture(compiler.model.product(
      { type: "reference", target: "part-model", id: "thing" }, { type: "scene" },
    ));
    const hinge = scene.affordances?.filter(({ id }) => id === "leaf");
    assert.equal(hinge?.length, 1);
    assert.ok(hinge![0]!.rides && hinge![0]!.rides !== "leaf");
    assert.equal(hinge![0]!.rides, "leaf#1");
    assert.equal(scene.affordances?.filter(({ id, kind }) => id === "leaf#1" && kind === "hinge").length, 1);
  } finally {
    compiler.close();
  }
});

test("each keyed plank occupies its own half-cell from the end of the pin", () => {
  const bridge = AutoMovieArchetypeDrawbridge.part({ length: 4, pin: 0.14, plank: 0.06, build: { planks: 7 } });
  const leaf = bridge.uses.leaf!.part;
  assert.ok(leaf.type === "assembly");
  const deck = leaf.uses.planks!.part;
  assert.ok(deck.type === "assembly");
  const keys = Array.from({ length: 7 }, (_, index) => String(index + 1));
  const ports = (use: string) => Object.fromEntries(keys.map((key) =>
    ["p" + key, use === "plank" ? { use, name: "origin", key } : { use, name: "p" + key }]));
  const probes = { ...deck, ports: { ...deck.ports, ...ports("plank") } };
  const span = {
    ...leaf, ports: { ...leaf.ports, ...ports("planks") },
    uses: { ...leaf.uses, planks: { ...leaf.uses.planks!, part: probes } },
  };
  const measured = {
    ...bridge, ports: { ...bridge.ports, ...ports("leaf") },
    uses: { ...bridge.uses, leaf: { ...bridge.uses.leaf!, part: span } },
  };
  readObjects({ measured }, ({ port }) => {
    for (const key of keys) {
      const [x, y, z] = port("measured", "p" + key).at;
      assert.ok(Math.abs(x) < 1e-9);
      assert.ok(Math.abs(y + 0.03) < 1e-9);
      assert.ok(Math.abs(z - (0.14 + (Number(key) - 0.5) * 3.86 / 7)) < 1e-9);
    }
  });
});

test("invalid plank counts and the exact gap limit remain observable after a valid course", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const deck = (planks: number, joint: number) => AutoMovieArchetypeDrawbridge.part({
      length: 4.25, pin: 0.25, build: { planks, joint },
    });
    const good = readPartProducts(compiler, deck(8, 0.008));
    assert.deepEqual(good.errors, []);
    for (const count of [-1, 0, 1.5]) {
      const bad = readPartProducts(compiler, deck(count, 0.008));
      assert.ok(bad.errors.some(({ value }) => value === count));
    }
    const gap = readPartProducts(compiler, deck(8, 0.5));
    assert.ok(gap.errors.some(({ reason }) => reason.includes("plank gap")));
    assert.deepEqual(readPartProducts(compiler, deck(8, 0.008)).bounds, good.bounds);
  } finally {
    compiler.close();
  }
});
