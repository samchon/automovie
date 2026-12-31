import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeAccessHardware } from "./AutoMovieArchetypeAccessHardware";

test("AccessHardware declares key, keycard, accessKeypad and doorbell assemblies with real sites and controls", () => {
  const key = AutoMovieArchetypeAccessHardware.part({ kind: "key" });
  assert.equal(key.type, "assembly");
  assert.ok(key.uses[key.base]);
  for (const site of ["bowGrip", "bladeAxis", "tip"] as const) assert.ok(key.sites?.[site], `key missing site ${site}`);

  const card = AutoMovieArchetypeAccessHardware.part({ kind: "keycard" });
  for (const site of ["pinch", "tapFace"] as const) assert.ok(card.sites?.[site], `keycard missing site ${site}`);

  const pad = AutoMovieArchetypeAccessHardware.part({ kind: "accessKeypad" });
  for (const name of ["keys0", "keys1", "keys2", "keys3", "keys4", "keys5", "keys6", "keys7", "keys8", "keys9", "enterKey"] as const) {
    assert.ok(pad.sites?.[name], `keypad missing site ${name}`);
    assert.ok(pad.controls?.[name], `keypad missing control ${name}`);
  }
  assert.ok(pad.sites?.cardZone, "keypad missing cardZone");

  const bell = AutoMovieArchetypeAccessHardware.part({ kind: "doorbell" });
  assert.ok(bell.sites?.button, "doorbell missing button site");
  assert.ok(bell.controls?.button, "doorbell missing button control");
});

test("AccessHardware preserves symbolic measures, faulty values, colors and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeAccessHardware.part({ kind: "accessKeypad", plateWidth: { dimension: "plateWidth" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"plateWidth"'));
  const faulty = AutoMovieArchetypeAccessHardware.part({ kind: "accessKeypad", plateWidth: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  const colored = AutoMovieArchetypeAccessHardware.part({ kind: "doorbell", colors: { plate: "#112233", button: "#445566" } });
  assert.ok(JSON.stringify(colored).includes("#112233"));
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeAccessHardware.part({ kind: "keycard" }), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});
