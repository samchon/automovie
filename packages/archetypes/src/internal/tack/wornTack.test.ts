import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeCaptureDetails } from "../../executable/internal/archetypeCaptureDetails";
import { assertFitting } from "../test/archetypes/assertFitting";

const subjects = archetypeCaptureDetails({});

test("the box bears on the pad at two lashings with its stated load between them", () => {
  const { after, extent } = assertFitting(subjects.AutoMovieArchetypePackLoad!.create, "load");
  const { base, detailed } = extent("load");
  for (const [i, edge] of base.entries())
    assert.ok(Math.abs(edge - detailed[i]!) < 1e-9, String(i));
  const onPad = after("load").filter(({ y }) => Math.abs(y) < 1e-9);
  for (const sign of [-1, 1]) {
    const ends = onPad.filter(({ x }) => sign * x > 0).map(({ x }) => sign * x);
    // An eased strap bears on a narrower flat centred 150 mm from the middle.
    const first = Math.min(...ends);
    const last = Math.max(...ends);
    assert.ok(first < 0.15 && last > 0.15);
    assert.ok(Math.abs((first + last) / 2 - 0.15) < 1e-9);
  }
});

test("the collar closes around the selected dog's neck without replacing the lead", () => {
  const { drawn, after, before } = assertFitting(subjects["AutoMovieArchetypeDog-collar"]!.create, "collar");
  assert.deepEqual(after("lead"), before("lead"));
  assert.ok(!drawn.has("lead"));
});

test("the beam and both packs carry open hooks with two uprights each", () => {
  const { drawn } = assertFitting(subjects["AutoMovieArchetypeOx-loaded"]!.create, "yoke-beam");
  for (const side of ["left", "right"]) assert.ok(drawn.has(`pack-${side}-pad`));
  for (const hook of ["yoke-hitch", "pack-left-hook", "pack-right-hook"])
    for (const bar of ["base", "upright--1", "upright-1"])
      assert.ok(drawn.has(`${hook}-${bar}`), hook);
});

test("both iron treads stay with the double saddle through the swing and drop", () => {
  const { drawn } = assertFitting(subjects["AutoMovieArchetypeEquid-double"]!.create, "saddle", "saddle", [
    { leftStirrupSwing: [17.5], rightStirrupLeather: [0.05] },
    { leftStirrupSwing: [35], rightStirrupLeather: [0.1] },
  ]);
  for (const name of ["stirrup-left", "stirrup-right", "pillionPad"])
    assert.ok(drawn.has(name), name);
});

for (const [kind, part, others] of [
  ["sidesaddle", "saddle", ["stirrup-left"]],
  ["surcingle", "surcingle", ["pad", "handle-left", "handle-right"]],
  ["harness", "pad", ["blinker-left", "blinker-right"]],
] as const)
  test(`the ${kind} keeps its fittings on their supports`, () => {
    const { drawn } = assertFitting(subjects[`AutoMovieArchetypeEquid-${kind}`]!.create, part);
    for (const name of others) assert.ok(drawn.has(name), name);
    if (kind === "sidesaddle") assert.ok(!drawn.has("stirrup-right"));
    if (kind === "harness") assert.ok(!drawn.has("collar"));
  });
