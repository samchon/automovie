import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeControl } from "./AutoMovieArchetypeControl";

test("Control declares lever and dial assemblies with expected sites and controls", () => {
  const lever = AutoMovieArchetypeControl.part({ kind: "lever" });
  assert.equal(lever.type, "assembly");
  assert.ok(lever.uses[lever.base]);
  assert.ok(lever.sites?.knob);
  assert.ok(lever.controls?.shaft);

  const dial = AutoMovieArchetypeControl.part({ kind: "dial" });
  assert.equal(dial.type, "assembly");
  assert.ok(dial.uses[dial.base]);
  assert.ok(dial.controls?.dial);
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

test("Control specimen mode omits model defaults, rejects lever on specimen, and defaults dial reverse to zero", () => {
  const lever = AutoMovieArchetypeControl.part({ kind: "lever", source: "specimen", lever: "100", length: 0.2 });
  assert.equal(lever.draw?.choices?.source.value, "specimen");
  assert.equal(lever.draw?.fixed?.knob, undefined);
  assert.equal(lever.draw?.choices?.source.options.specimen.choices?.lever?.value, "100");
  const dial = AutoMovieArchetypeControl.part({ kind: "dial", source: "specimen", head: 0.06 });
  assert.equal(dial.draw?.choices?.source.value, "specimen");
  assert.equal(dial.draw?.fixed?.proud, undefined);
  assert.equal(dial.draw?.fixed?.reverse, 0);
});
