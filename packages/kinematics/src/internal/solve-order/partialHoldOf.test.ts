import type {
  IAutoMovieDirections,
  IAutoMovieRig,
  IAutoMovieStagingGoal,
  IAutoMovieStagingRelation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsSolveOrder } from "../../services/AutoMovieKinematicsSolveOrder";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { layBase } from "../root-carrying/layBase";
import { solveSecond } from "../target-solving/solveSecond";
import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";

const BOUNDED: IAutoMovieDirections = {
  x: { type: "held", value: 0 },
  y: { type: "held", value: 0 },
  z: { type: "held", value: 0 },
  turnX: { type: "bounded", least: -15, most: 15 },
  turnY: { type: "bounded", least: -15, most: 15 },
  turnZ: { type: "bounded", least: -15, most: 15 },
};

const HELPER: IAutoMovieDirections = {
  x: { type: "held", value: 0 },
  y: { type: "held", value: 0 },
  z: { type: "held", value: 0 },
  turnX: { type: "open" },
  turnY: { type: "bounded", least: -20, most: 20 },
  turnZ: { type: "bounded", least: -15, most: 15 },
};

/** Fixed base with two independent 2-axis slider branches moving in the XZ plane. */
const TWO_SLIDER_BASE: IAutoMovieRig = {
  type: "rig",
  id: "base",
  links: [
    { id: "root", mass: null, solids: [] },
    { id: "hand1", mass: null, solids: [] },
    { id: "hand2", mass: null, solids: [] },
  ],
  joints: [
    {
      id: "slider1",
      parent: "root",
      child: "hand1",
      frame: TRIAL_ORIGIN,
      motion: {
        type: "axes",
        axes: [
          { id: "x", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -1, most: 1 }, rest: 0 },
          { id: "z", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: -1, most: 1 }, rest: 0 },
        ],
      },
    },
    {
      id: "slider2",
      parent: "root",
      child: "hand2",
      frame: TRIAL_ORIGIN,
      motion: {
        type: "axes",
        axes: [
          { id: "x", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -1, most: 1 }, rest: 0 },
          { id: "z", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: -1, most: 1 }, rest: 0 },
        ],
      },
    },
  ],
  sites: [
    { id: "pad1", on: { type: "link", id: "hand1", frame: TRIAL_ORIGIN }, surface: { type: "point" } },
    { id: "pad2", on: { type: "link", id: "hand2", frame: TRIAL_ORIGIN }, surface: { type: "point" } },
  ],
};

/** Movable load with its own internal joint (a sliding part along Y). */
const JOINTED_LOAD: IAutoMovieRig = {
  type: "rig",
  id: "load",
  links: [
    { id: "body", mass: null, solids: [] },
    { id: "trigger", mass: null, solids: [] },
  ],
  joints: [
    {
      id: "pull",
      parent: "body",
      child: "trigger",
      frame: TRIAL_ORIGIN,
      motion: {
        type: "axes",
        axes: [{ id: "slide", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 0.02 }, rest: 0 }],
      },
    },
  ],
  sites: [
    { id: "grip", on: { type: "link", id: "body", frame: TRIAL_ORIGIN }, surface: { type: "point" } },
    { id: "sight", on: { type: "link", id: "body", frame: { position: { x: 0, y: 0.05, z: 0.1 }, rotation: TRIAL_ORIGIN.rotation } }, surface: { type: "point" } },
  ],
};

describe("Partly constrained carry propagation", (): void => {
  test("a goal on a partly held carried load opens its movable bearer chain without rigidifying the load", (): void => {
    const primary: IAutoMovieStagingRelation = {
      type: "relation",
      id: "primary",
      meet: "frames",
      during: spanOf(atMoment("begin"), atMoment("end")),
      a: onBody("load", "grip"),
      b: onBody("base", "pad1"),
      lead: 0,
      hold: BOUNDED,
    };
    const secondary: IAutoMovieStagingRelation = {
      type: "relation",
      id: "secondary",
      meet: "frames",
      during: spanOf(atMoment("begin"), atMoment("end")),
      a: onBody("load", "grip"),
      b: onBody("base", "pad2"),
      lead: 1,
      hold: HELPER,
    };
    const goal: IAutoMovieStagingGoal = goalOnPlace(
      "aim",
      atMoment("end"),
      onBody("load", "sight"),
      { x: 0.2, y: 0.05, z: 0.3 },
    );
    const raw = {
      ...TRIAL_SETTING,
      id: "bounded-carry",
      end: atMoment("end"),
      bodies: [
        placeBody("base", TWO_SLIDER_BASE, {}, true),
        placeBody("load", JOINTED_LOAD),
      ],
      statements: [momentAt("begin", 0), momentAt("end", 1), primary, secondary, goal],
    };
    const staging = acceptStaged(readStaged(raw));
    const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
    const open = [
      { body: 0, root: false, coordinates: Int32Array.of(0, 1, 2, 3) },
      { body: 1, root: true, coordinates: Int32Array.of(0) },
    ];

    // With goal + primary + secondary: primary slider (body 0, coords 0, 1) must be opened without rigidifying the load.
    const withGoal = acceptStaged(AutoMovieKinematicsSolveOrder.order({
      staging, reads, active: Int32Array.of(2, 3, 4), open, rows: new Int32Array(0),
    }));
    assert.deepEqual(withGoal.carried, [], "bounded grip must not rigidify the load");
    const baseCoords = withGoal.parts.flatMap((part) =>
      part.unknowns.filter(({ body }) => body === 0).flatMap(({ coordinates }) => [...coordinates]),
    );
    assert.ok(baseCoords.includes(0) && baseCoords.includes(1), `primary slider must belong to ordered pose unknowns: ${JSON.stringify(withGoal.parts)}`);
    assert.ok(baseCoords.includes(2) && baseCoords.includes(3), `secondary slider must belong to ordered pose unknowns: ${JSON.stringify(withGoal.parts)}`);

    // With open: null (as used by decidingStatements / wayTracks / findMassGroups),
    // partial carry propagation must still open the bearer chain when a goal moves the load.
    const withNullOpen = acceptStaged(AutoMovieKinematicsSolveOrder.order({
      staging, reads, active: Int32Array.of(2, 3, 4), open: null, rows: new Int32Array(0),
    }));
    assert.deepEqual(withNullOpen.carried, [], "bounded grip must not rigidify the load with open: null");
    const nullOpenBase = withNullOpen.parts.flatMap((part) =>
      part.unknowns.filter(({ body }) => body === 0).flatMap(({ coordinates }) => [...coordinates]),
    );
    assert.ok(nullOpenBase.includes(0) && nullOpenBase.includes(1), `primary slider must remain open with open: null: ${JSON.stringify(withNullOpen.parts)}`);
    assert.ok(nullOpenBase.includes(2) && nullOpenBase.includes(3), `secondary slider must remain open with open: null: ${JSON.stringify(withNullOpen.parts)}`);

    // No-goal control: with only primary hold active, the bearer stays frozen and carries normally.
    const noGoal = acceptStaged(AutoMovieKinematicsSolveOrder.order({
      staging, reads, active: Int32Array.of(2), open, rows: new Int32Array(0),
    }));
    const noGoalBase = noGoal.parts.flatMap((part) =>
      part.unknowns.filter(({ body }) => body === 0).flatMap(({ coordinates }) => [...coordinates]),
    );
    assert.deepEqual(noGoalBase, [], "no-goal control must not move the bearer");
    const noGoalNullOpen = acceptStaged(AutoMovieKinematicsSolveOrder.order({
      staging, reads, active: Int32Array.of(2), open: null, rows: new Int32Array(0),
    }));
    const noGoalNullBase = noGoalNullOpen.parts.flatMap((part) =>
      part.unknowns.filter(({ body }) => body === 0).flatMap(({ coordinates }) => [...coordinates]),
    );
    assert.deepEqual(noGoalNullBase, [], "no-goal control with open: null must not move the bearer");

    // End-to-end solve: both sliders move, goal and both holds are met.
    const timed = timeStaging(raw);
    const { pieces } = acceptStaged(layBase(timed));
    const knot = acceptStaged(solveSecond(timed, {
      unit: "bounded-carry",
      second: 1,
      pieces,
      open,
      stated: () => false,
      solved: [],
      needed: [4],
    }));
    assert.ok(knot.parts.every(({ answers }) => answers.every(({ outcome }) => outcome.type === "met")), JSON.stringify(knot.parts));
    const basePose = knot.pose.bodies[0]!;
    const loadPose = knot.pose.bodies[1]!;
    // Primary and secondary sliders track the load root while the bounded grip keeps its own turn freedom.
    near(basePose.values[0]!, loadPose.root.position.x, TRIAL_SETTING.tolerance.distance, "primary slider x matches load");
    near(basePose.values[1]!, loadPose.root.position.z, TRIAL_SETTING.tolerance.distance, "primary slider z matches load");
    near(basePose.values[2]!, loadPose.root.position.x, TRIAL_SETTING.tolerance.distance, "secondary slider x matches load");
    near(basePose.values[3]!, loadPose.root.position.z, TRIAL_SETTING.tolerance.distance, "secondary slider z matches load");
    assert.ok(basePose.values[0]! > 0.15 && basePose.values[1]! > 0.15, `primary slider moved: ${basePose.values[0]}, ${basePose.values[1]}`);
    assert.ok(basePose.values[2]! > 0.15 && basePose.values[3]! > 0.15, `secondary slider moved: ${basePose.values[2]}, ${basePose.values[3]}`);
  });
});
