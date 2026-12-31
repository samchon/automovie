import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMixer } from "./AutoMovieArchetypeMixer";

test("Mixer compose exposes mount, mouth, grip, tap and lift capabilities", () => {
  const assembly = AutoMovieArchetypeMixer.compose();
  assert.equal(assembly.type, "assembly");
  for (const port of ["base", "mount", "mouth", "grip", "tap", "lift"] as const) {
    assert.ok(assembly.ports?.[port], "missing port " + port);
  }
  for (const site of ["mouth", "grip", "tap", "lift"] as const) {
    assert.ok(assembly.sites?.[site], "missing site " + site);
  }
  for (const control of ["tap", "lift"] as const) {
    assert.ok(assembly.controls?.[control], "missing control " + control);
  }
  assert.equal(assembly.controls?.pouring, undefined, "omitted stream has no pouring channel");
  const streaming = AutoMovieArchetypeMixer.compose({
    stream: { flow: 0.0002, speed: 0.2, falls: 0.15 },
  });
  assert.ok(streaming.controls?.pouring, "authored stream exposes pouring channel");
  assert.ok(streaming.uses.water, "authored stream mounts a water stream occurrence");
  assert.deepEqual(streaming.controls?.pouring, { use: "water", name: "pouring" });
});

test("Mixer compose preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeMixer.compose({ bodyHeight: { dimension: "bodyHeight" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"bodyHeight"'));
  const faulty = AutoMovieArchetypeMixer.compose({ bodyHeight: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeMixer.compose(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("Mixer deck mounts a default or supplied mixer on the deck top", () => {
  const assembly = AutoMovieArchetypeMixer.deck();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.ports?.base && assembly.ports.top);
  assert.ok(assembly.sites?.top);
  assert.ok(assembly.uses.mixer, "default mixer use exists");
  assert.ok(assembly.joins.mixerOnDeck, "fixed mount join exists");
  const supplied = AutoMovieArchetypeMixer.deck({
    width: { dimension: "width" },
    mixer: AutoMovieArchetypeMixer.compose(),
    hasStream: true,
  });
  assert.ok(JSON.stringify(supplied).includes('"dimension":"width"'));
  assert.ok(supplied.controls?.pouring, "streaming deck exposes pouring channel");
  assert.deepEqual(supplied.controls?.pouring, { use: "mixer", name: "pouring" });
  const faulty = AutoMovieArchetypeMixer.deck({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  const mirrored = AutoMovieArchetypePart.use(assembly, { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});
