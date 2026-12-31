import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeControl } from "./AutoMovieArchetypeControl";

test("Control declares lever and dial assemblies with expected sites and controls", () => {
  const lever = AutoMovieArchetypeControl.part({ kind: "lever" });
  assert.equal(lever.type, "assembly");
  assert.ok(lever.uses[lever.base]);
  assert.ok(lever.sites?.knob);
  assert.ok(lever.sites?.shaft);

  const dial = AutoMovieArchetypeControl.part({ kind: "dial" });
  assert.equal(dial.type, "assembly");
  assert.ok(dial.uses[dial.base]);
  assert.ok(dial.sites?.dial);
});

test("Control preserves symbolic measures, faulty values, colors and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeControl.part({ kind: "lever", height: { dimension: "height" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"height"'));
  const faulty = AutoMovieArchetypeControl.part({ kind: "dial", height: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  const colored = AutoMovieArchetypeControl.part({ kind: "lever", colors: { knob: "#123456" } });
  assert.ok(JSON.stringify(colored).includes("#123456"));
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeControl.part({ kind: "lever" }), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});
