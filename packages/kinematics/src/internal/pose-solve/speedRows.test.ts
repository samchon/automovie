import assert from "node:assert/strict";
import { test } from "vitest";

import { GROUND_RIG } from "../test/GROUND_RIG";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { readState } from "./readState";
import { speedRows } from "./speedRows";
import { stateProblem } from "./stateProblem";

test("linear and angular velocity wishes on the same frame pair read frame columns once", (): void => {
  const stated = stateBodies({
    bodies: [{ rig: drawChain("arm", [{ length: 0.5 }, { length: 0.5 }]), fixed: false }],
    statements: [{
      ...wishFrame({ id: "move", of: onBody("arm", "tip"), hold: { x: 0.5, y: 0.5 } }),
      aim: {
        type: "frame",
        in: { type: "world" },
        frame: onBody("arm", "tip"),
        velocity: { linear: { x: 1, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 10 } },
        speedTolerance: 0.01,
        turnTolerance: 1,
      },
    }],
  });
  const problem = stateProblem(askPose(stated));
  assert.equal(problem.speeds.length, 2, "linear and angular velocity create two speed entries");
  const pose = {
    bodies: stated.pose.bodies.map((one) => ({
      ...one,
      velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
      rates: new Float64Array(one.values.length),
    })),
  };
  const state = readState(problem, pose);
  let columnReads: number = 0;
  const watchedScene = {
    ...state.scene,
    get columnsByBody() {
      ++columnReads;
      return state.scene.columnsByBody;
    },
  };
  const rows = speedRows(problem, { scene: watchedScene });
  assert.equal(rows.length, 6, "all three linear and three angular speed rows are emitted");
  assert.equal(columnReads, 2, "shared frame pair reads moving body columns once per frame (a + b)");

  // Positive control: a second distinct frame pair triggers a second pair of column reads.
  const secondSpeed = {
    ...problem.speeds[1]!,
    ask: problem.speeds[1]!.ask.type === "hold"
      ? { ...problem.speeds[1]!.ask, b: { ...problem.speeds[1]!.ask.b } }
      : problem.speeds[1]!.ask,
  };
  let separateReads: number = 0;
  const separateScene = {
    ...state.scene,
    get columnsByBody() {
      ++separateReads;
      return state.scene.columnsByBody;
    },
  };
  const separateRows = speedRows({ ...problem, speeds: [problem.speeds[0]!, secondSpeed] }, { scene: separateScene });
  assert.equal(separateRows.length, 6);
  assert.equal(separateReads, 4, "distinct frame objects read columns twice per frame");
  for (let index: number = 0; index < rows.length; ++index) {
    assert.deepEqual(rows[index]!.change, separateRows[index]!.change);
    assert.equal(rows[index]!.drift, separateRows[index]!.drift);
  }
});

test("surface contact slip directions at contact begin share one relateHold evaluation", (): void => {
  const rig = drawChain("leg", [{ length: 0.5 }], {
    sites: [{
      id: "sole",
      material: "steel",
      on: { type: "link", id: "link-1", frame: { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      surface: { type: "patch", outline: [{ x: -0.05, z: -0.05 }, { x: 0.05, z: -0.05 }, { x: 0.05, z: 0.05 }, { x: -0.05, z: 0.05 }] },
    }],
  });
  const stated = stateBodies({
    bodies: [{ rig, fixed: false }, { rig: GROUND_RIG, fixed: true }],
    statements: [{
      type: "relation",
      id: "stands",
      meet: "surfaces",
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      a: onBody("ground", "top"),
      b: onBody("leg", "sole"),
      hold: { x: { type: "kept", at: atMoment("start") }, z: { type: "kept", at: atMoment("start") } },
    }],
  });
  const problem = stateProblem(askPose(stated, { second: 0, side: "right" }));
  assert.equal(problem.speeds.length, 2, "x and z kept slip create two non-wished speed entries");
  const pose = {
    bodies: stated.pose.bodies.map((one) => ({
      ...one,
      velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
      rates: new Float64Array(one.values.length),
    })),
  };
  const state = readState(problem, pose);
  let columnReads: number = 0;
  const watchedScene = {
    ...state.scene,
    get columnsByBody() {
      ++columnReads;
      return state.scene.columnsByBody;
    },
  };
  const rows = speedRows(problem, { scene: watchedScene });
  assert.equal(rows.length, 2, "both x and z slip speed rows are emitted");
  assert.equal(columnReads, 2, "shared surface contact evaluates relateHold once (one read per frame)");

  // Positive control: distinct surface asks evaluate relateHold twice.
  const secondSpeed = {
    ...problem.speeds[1]!,
    ask: problem.speeds[1]!.ask.type === "hold"
      ? { ...problem.speeds[1]!.ask, b: { ...problem.speeds[1]!.ask.b } }
      : problem.speeds[1]!.ask,
  };
  let separateReads: number = 0;
  const separateScene = {
    ...state.scene,
    get columnsByBody() {
      ++separateReads;
      return state.scene.columnsByBody;
    },
  };
  const separateRows = speedRows({ ...problem, speeds: [problem.speeds[0]!, secondSpeed] }, { scene: separateScene });
  assert.equal(separateRows.length, 2);
  assert.equal(separateReads, 4, "distinct surface asks evaluate relateHold twice");
});
