import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeKitchenSink } from "./AutoMovieArchetypeKitchenSink";

test("KitchenSink composes cabinet, pierced worktop, bowl, mixer tap and contacts", () => {
  const assembly = AutoMovieArchetypeKitchenSink.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  for (const port of ["base", "edge", "bowl", "mouth", "handle"] as const) assert.ok(assembly.ports?.[port], `missing port ${port}`);
  for (const site of ["edge", "bowl", "mouth", "handle"] as const) assert.ok(assembly.sites?.[site], `missing site ${site}`);
  assert.ok(assembly.controls?.tapTurn);
  assert.ok(assembly.controls?.handleLift);
});

test("KitchenSink preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeKitchenSink.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'));
  const faulty = AutoMovieArchetypeKitchenSink.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeKitchenSink.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("KitchenSink mounts a stream occurrence and forwards pouring when stream is true", () => {
  const streaming = AutoMovieArchetypeKitchenSink.part({ stream: true });
  assert.ok(streaming.uses.water, "water stream occurrence exists");
  assert.deepEqual(streaming.joins.water?.from, { use: "body", name: "mouth" });
  assert.deepEqual(streaming.controls?.pouring, { use: "water", name: "pouring" });
  const plain = AutoMovieArchetypeKitchenSink.part();
  assert.equal(plain.uses.water, undefined);
  assert.equal(plain.controls?.pouring, undefined);
});
