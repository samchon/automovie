import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMirror } from "./AutoMovieArchetypeMirror";

test("Mirror declares wall and cheval assemblies with face site and optional tilt", () => {
  const wall = AutoMovieArchetypeMirror.part({ kind: "wall" });
  assert.equal(wall.type, "assembly");
  assert.ok(wall.uses[wall.base]);
  assert.ok(wall.sites?.face);

  const cheval = AutoMovieArchetypeMirror.part({ kind: "cheval" });
  assert.equal(cheval.type, "assembly");
  assert.ok(cheval.uses[cheval.base]);
  assert.ok(cheval.sites?.face);
});

test("Mirror preserves symbolic measures, faulty values, colors and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeMirror.part({ kind: "wall", width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'));
  const faulty = AutoMovieArchetypeMirror.part({ kind: "wall", width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  const colored = AutoMovieArchetypeMirror.part({ kind: "wall", colors: { frame: "#223344" } });
  assert.ok(JSON.stringify(colored).includes("#223344"));
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeMirror.part({ kind: "cheval" }), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("Mirror specimen mode requires authored sizes and rejects an explicit wall size", () => {
  const wall = AutoMovieArchetypeMirror.part({ kind: "wall", source: "specimen", size: "24x36", width: 0.6 });
  assert.equal(wall.draw?.choices?.source.value, "specimen");
  assert.equal(wall.draw?.fixed?.height, undefined);
  assert.equal(wall.draw?.choices?.source.options.specimen.choices?.size?.value, "24x36");
  const cheval = AutoMovieArchetypeMirror.part({ kind: "cheval", source: "specimen", width: 0.5 });
  assert.equal(cheval.draw?.choices?.source.value, "specimen");
  assert.equal(cheval.draw?.fixed?.depth, undefined);
});
