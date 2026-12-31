import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeJellyfish } from "./AutoMovieArchetypeJellyfish";

test("Jellyfish part returns a reusable assembly with its public base and preserves authored inputs", () => {
  const assembly = AutoMovieArchetypeJellyfish.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  const symbolic = AutoMovieArchetypeJellyfish.part({ bellDiameter: { dimension: "bellDiameter" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"bellDiameter"'));
  const faulty = AutoMovieArchetypeJellyfish.part({ bellDiameter: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(assembly, { mirror: "x" }).mirror, "x");
});

test("Jellyfish forwards custom pulse contraction ratio into the bell form", () => {
  const custom = AutoMovieArchetypeJellyfish.part({ pulse: 0.5 });
  assert.ok(JSON.stringify(custom.uses.bell).includes("0.5"));
});

test("Jellyfish build path preserves thread/margin/tentacle ids and bell hollowness constraint", () => {
  const built = AutoMovieArchetypeJellyfish.part({
    bellDiameter: 0.2,
    bellHeight: 0.01,
    bellWall: 0.015,
    tentacleLength: 0.45,
    massKg: 0.35,
    build: { pulse: 0.5, tentacles: 24, tentacleLinks: 2, arms: 0 },
  });
  assert.ok(built.uses.thread1 !== undefined);
  assert.ok(built.uses.thread7 !== undefined);
  assert.ok(built.joins.margin1 !== undefined);
  assert.ok(built.joins.tentacle1Link2 !== undefined);
  assert.deepEqual((built.joins.tentacle1 as { readonly side?: unknown }).side, { x: 0, y: 0, z: 1 });
  assert.deepEqual((built.joins.tentacle1Link2 as { readonly side?: unknown }).side, { x: 0, y: -1, z: 0 });
  assert.equal(built.draw?.constraints?.[0]?.reason, "The bell is hollow under its top.");
});
