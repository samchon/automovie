import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeMakeupItem } from "./AutoMovieArchetypeMakeupItem";

test("declares a makeup brush with optional flex lean and powder coat channel", () => {
  const brush = AutoMovieArchetypeMakeupItem.part({ kind: "makeupBrush" });
  assert.equal(brush.type, "assembly");
  assert.equal(brush.totalKg, AutoMovieArchetypeMakeupItem.REFERENCE.makeupBrush.mass);
  assert.ok(brush.sites?.grip && brush.sites.tip);
  assert.equal(brush.controls?.powder, undefined);

  const dressed = AutoMovieArchetypeMakeupItem.part({
    kind: "makeupBrush",
    give: 0.008,
    powder: { r: 0.9, g: 0.7, b: 0.6 },
  });
  assert.ok(dressed.controls?.powder && dressed.outputs?.length === 1);
});

test("declares mascara tube with optional filling and mascara wand with coat channel", () => {
  const tube = AutoMovieArchetypeMakeupItem.part({
    kind: "mascaraTube",
    mascara: { level: 0.75 },
  });
  assert.ok(tube.sites?.tubeBody && tube.sites.wandSeat && tube.controls?.filling);

  const wand = AutoMovieArchetypeMakeupItem.part({
    kind: "mascaraWand",
    mascara: { r: 0.05, g: 0.05, b: 0.06 },
  });
  assert.ok(wand.sites?.capGrip && wand.sites.seat && wand.sites.wandTip && wand.controls?.mascara);
});
