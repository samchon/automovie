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