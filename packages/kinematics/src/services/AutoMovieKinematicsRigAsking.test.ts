import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { CLOTHED_RIG } from "../internal/test/CLOTHED_RIG";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsRigAsking } from "./AutoMovieKinematicsRigAsking";

const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };
const STILL = { position: { x: 0, y: 0, z: 0 }, rotation: UPRIGHT };

test("no declared relation needs no link geometry on either rig", () => {
  for (const source of [CLOTHED_RIG, EXCAVATOR_RIG]) {
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: { ...source, relations: [] } }));
    let visits = 0;
    const watched = { ...rig, get links() { ++visits; return rig.links; } };
    assert.deepEqual(acceptStaged(AutoMovieKinematicsRigAsking.askRelations({ rig: watched })), []);
    assert.equal(visits, 0);
  }
});

test("askRelations proves passing apart, reports breaching miss, honors evaluation budget, and keeps edit/restore parity", () => {
  const makeRig = (childX: number, gap: number): IAutoMovieRig => ({
    type: "rig",
    id: `hinge-pair-${childX}`,
    materials: [{ id: "iron" }],
    links: [
      {
        id: "base",
        mass: null,
        solids: [{ kind: "sphere", id: "ball-a", material: "iron", radius: 0.2, transform: STILL }],
      },
      {
        id: "arm",
        mass: null,
        solids: [{ kind: "sphere", id: "ball-b", material: "iron", radius: 0.2, transform: STILL }],
      },
    ],
    joints: [{
      id: "slide",
      parent: "base",
      child: "arm",
      frame: { position: { x: childX, y: 0, z: 0 }, rotation: UPRIGHT },
      motion: {
        type: "axes",
        axes: [{ id: "x", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 0.2 }, rest: 0 }],
      },
    }],
    relations: [{
      type: "apart",
      id: "clear",
      a: ["base"],
      b: ["arm"],
      gap,
      tolerance: 0.005,
    }],
  });

  // Clear separation: centers at [1.0, 1.2], radii 0.2+0.2 => distance >= 0.6 >= gap 0.5.
  const clearRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: makeRig(1.0, 0.5) }));
  const clearResult = acceptStaged(AutoMovieKinematicsRigAsking.askRelations({ rig: clearRig }));
  assert.equal(clearResult.length, 1);
  assert.equal(clearResult[0]!.id, "clear");
  assert.equal(clearResult[0]!.passed, true);
  assert.equal(clearResult[0]!.miss, 0);

  // Breaching separation: centers at [0.5, 0.7], distance 0.1 < gap 0.5 => miss ~0.4.
  const breachRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: makeRig(0.5, 0.5) }));
  const breachResult = acceptStaged(AutoMovieKinematicsRigAsking.askRelations({ rig: breachRig }));
  assert.equal(breachResult.length, 1);
  assert.equal(breachResult[0]!.passed, false);
  assert.ok(breachResult[0]!.miss > 0.35);
  assert.deepEqual(breachResult[0]!.pair, ["base", "arm"]);

  // Tight evaluation budget (most: 1) never fabricates passed: true on an undecided moving relation.
  const tightRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: makeRig(0.95, 0.54) }));
  const budgeted = acceptStaged(AutoMovieKinematicsRigAsking.askRelations({ rig: tightRig, most: 1 }));
  assert.equal(budgeted.length, 1);
  assert.equal(budgeted[0]!.passed, false);
  assert.ok(budgeted[0]!.missing !== null || budgeted[0]!.miss > 0);

  // Edit and restore parity.
  const restored = acceptStaged(AutoMovieKinematicsRigAsking.askRelations({ rig: clearRig }));
  assert.deepEqual(restored, clearResult);
});
