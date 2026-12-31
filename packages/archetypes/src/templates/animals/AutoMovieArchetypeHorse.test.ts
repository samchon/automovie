import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeHorse } from "./AutoMovieArchetypeHorse";

test("Horse part returns a reusable assembly with its public base and preserves authored inputs", () => {
  const assembly = AutoMovieArchetypeHorse.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  const symbolic = AutoMovieArchetypeHorse.part({ withersHeight: { dimension: "withersHeight" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"withersHeight"'));
  const faulty = AutoMovieArchetypeHorse.part({ withersHeight: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(assembly, { mirror: "x" }).mirror, "x");
});

test("Horse publishes closed-form wearerRings for barrel, saddle, chest and croup", () => {
  const horse = AutoMovieArchetypeHorse.part();
  assert.ok(horse.wearerRings !== undefined);
  for (const name of ["croup", "barrel", "saddle", "chest"]) {
    const ring: (typeof horse.wearerRings)[string] = horse.wearerRings[name];
    assert.ok(ring !== undefined, name);
    assert.equal(ring.points.length, 8);
    assert.equal(ring.line.length, 2);
    assert.deepEqual(ring.front, { x: 0, y: 1, z: 0 });
  }
});
