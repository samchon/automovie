import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeIroningSet } from "./AutoMovieArchetypeIroningSet";

test("declares a clothes iron with sliding steam button, hinged dial sub-assembly and sites", () => {
  const iron = AutoMovieArchetypeIroningSet.part({ kind: "clothesIron" });
  assert.equal(iron.type, "assembly");
  assert.equal(iron.totalKg, AutoMovieArchetypeIroningSet.REFERENCE.clothesIron.mass);
  assert.equal(iron.joins.steamButton?.type, "slide");
  assert.equal(iron.joins.dial?.type, "hinge");
  assert.ok(iron.controls?.steamButton && iron.controls.dial);
  assert.ok(iron.sites?.grip && iron.sites.soleplate && iron.sites.heelRest && iron.sites.steamButtonPush);
});

test("enforces gripRoom constraint on clothes iron when requested", () => {
  const iron = AutoMovieArchetypeIroningSet.part({ kind: "clothesIron", handleHeight: 0.03, gripRoom: 0.035 });
  assert.ok(iron.draw?.constraints && iron.draw.constraints.length === 1);
  assert.equal(iron.draw.constraints[0]?.reason, "Fingers need room between the handle and the dial.");
});

test("declares a folding ironing board with boardHeight slide and coupled leg frames", () => {
  const board = AutoMovieArchetypeIroningSet.part({ kind: "ironingBoard" });
  assert.equal(board.totalKg, AutoMovieArchetypeIroningSet.REFERENCE.ironingBoard.mass);
  assert.equal(board.joins.boardHeight?.type, "slide");
  assert.equal(board.joins.outerFrame?.type, "hinge");
  assert.equal(board.rig?.couplings?.length, 2);
  assert.ok(board.controls?.boardHeight && board.controls.outerFrame && board.controls.innerFrame);
  assert.ok(board.sites?.boardTop && board.sites.taperedNose && board.sites.ironRest);
});
