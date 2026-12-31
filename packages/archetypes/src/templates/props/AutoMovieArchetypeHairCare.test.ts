import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeHairCare } from "./AutoMovieArchetypeHairCare";

test("declares paddle and round hairbrushes with grip, bristleFace and finish drawings", () => {
  const paddle = AutoMovieArchetypeHairCare.part({ kind: "hairbrush", head: "paddle" });
  assert.equal(paddle.type, "assembly");
  assert.equal(paddle.totalKg, AutoMovieArchetypeHairCare.REFERENCE.hairbrush.mass);
  assert.ok(paddle.uses.handle && paddle.uses.head && paddle.uses.cushion && paddle.uses.bristles);
  assert.ok(paddle.sites?.grip && paddle.sites.bristleFace);
  const pBristles = paddle.uses.bristles.part;
  assert.ok(pBristles && typeof pBristles === "object" && "type" in pBristles && pBristles.type === "leaf");
  assert.equal(pBristles.drawing?.type, "finish");

  const round = AutoMovieArchetypeHairCare.part({ kind: "hairbrush", head: "round" });
  assert.equal(round.totalKg, AutoMovieArchetypeHairCare.REFERENCE.round.mass);
  assert.ok(round.uses.handle && round.uses.barrel && round.uses.bristles);
  assert.ok(round.sites?.grip && round.sites.bristleFace);
});

test("declares a hairdryer with spoke course, sliding power switch and outlet sites", () => {
  const dryer = AutoMovieArchetypeHairCare.part({ kind: "hairdryer" });
  assert.equal(dryer.totalKg, AutoMovieArchetypeHairCare.REFERENCE.hairdryer.mass);
  assert.ok(dryer.uses.spokes?.course && dryer.joins.powerSwitch?.type === "slide");
  assert.ok(dryer.controls?.powerSwitch);
  assert.ok(dryer.sites?.grip && dryer.sites.powerSwitchPush && dryer.sites.nozzle && dryer.sites.cordTail);
});
