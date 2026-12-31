import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { placeFrame } from "../frame-reading/placeFrame";
import { measureHold } from "../statement-measuring/measureHold";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { holdTarget } from "./holdTarget";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

test("holdTarget computes target place and attitude without reading derivative columns", (): void => {
  const stated = stateBodies({
    bodies: [{ rig: drawChain("arm", [{ length: 0.4 }, { length: 0.4 }]), fixed: true }],
    statements: [
      wishFrame({ id: "place", of: onBody("arm", "tip"), hold: { x: 0.2, y: 0.5, z: -0.1, turnX: 0, turnY: 0, turnZ: 0 } }),
      wishFrame({ id: "turnOnly", of: onBody("arm", "tip"), hold: { turnX: 15 } }),
    ],
  });
  const problem = stateProblem(askPose(stated));
  const state = readState(problem, stated.pose);
  const asks = [...problem.ground.asks.values()].flat().filter((ask) => ask.type === "hold");
  assert.equal(asks.length, 2);

  let columnReads: number = 0;
  let placingReads: number = 0;
  const watchedScene = {
    ...state.scene,
    get columnsByBody() {
      ++columnReads;
      return state.scene.columnsByBody;
    },
    get placing() {
      ++placingReads;
      return state.scene.placing;
    },
  };
  const placed = holdTarget(watchedScene, asks[0]!, "b");
  assert.ok(placed !== null);
  assert.ok(Math.abs(placed.position.x - 0.2) < 1e-12);
  assert.ok(Math.abs(placed.position.y - 0.5) < 1e-12);
  assert.ok(Math.abs(placed.position.z + 0.1) < 1e-12);
  assert.ok(placed.rotation !== null);
  assert.equal(columnReads, 0, "holdTarget never computes Jacobian columns");
  assert.equal(placingReads, 2, "holdTarget places each frame of the hold once");

  placingReads = 0;
  const turnOnly = holdTarget(watchedScene, asks[1]!, "b");
  assert.equal(turnOnly, null);
  assert.equal(columnReads, 0);
  assert.equal(placingReads, 0, "turn-only hold exits before placing frames");
});

test("holdTarget handles flat surface contact holds without reading derivative columns", (): void => {
  const rig = drawChain("leg", [{ length: 0.5 }], {
    sites: [{
      id: "sole",
      material: "steel",
      on: { type: "link", id: "link-1", frame: { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      surface: { type: "patch", outline: [{ x: -0.05, z: -0.05 }, { x: 0.05, z: -0.05 }, { x: 0.05, z: 0.05 }, { x: -0.05, z: 0.05 }] },
    }],
  });
  const stated = stateBodies({
    bodies: [{ rig, fixed: true }, { rig: GROUND_RIG, fixed: true }],
    statements: [{
      type: "relation",
      id: "stands",
      meet: "surfaces",
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      a: offsetFrom(onBody("ground", "top"), { x: 0.1, y: 0, z: 0.2 }),
      b: onBody("leg", "sole"),
      hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 }, turnX: { type: "held", value: 0 }, turnY: { type: "held", value: 0 }, turnZ: { type: "held", value: 0 } },
    }],
  });
  const problem = stateProblem(askPose(stated));
  const state = readState(problem, stated.pose);
  const ask = [...problem.ground.asks.values()].flat().find((one) => one.type === "hold")!;
  let columnReads: number = 0;
  const watchedKept = {
    ...state.scene,
    get columnsByBody() {
      ++columnReads;
      return state.scene.columnsByBody;
    },
  };
  const watchedScene = {
    ...state.scene,
    kept: new Map(ask.surfaces && ask.surfaces.from >= 0 ? [[ask.surfaces.from, watchedKept]] : []),
    get columnsByBody() {
      ++columnReads;
      return state.scene.columnsByBody;
    },
  };
  const target = holdTarget(watchedScene, ask, "b");
  assert.ok(target !== null);
  assert.ok(Math.abs(target.position.y) < 1e-12, `got y=${target.position.y}`);
  assert.equal(columnReads, 0, "flat surface hold computes target without Jacobian columns");

  // Positive control & exact-result oracle: measureHold reads derivative columns and yields the same target.
  let oracleColumnReads: number = 0;
  const oracleScene = {
    ...watchedScene,
    get columnsByBody() {
      ++oracleColumnReads;
      return state.scene.columnsByBody;
    },
  };
  const rows = new Map(measureHold(oracleScene, ask, -1, []).map((row) => [row.part, row]));
  assert.ok(oracleColumnReads > 0, "positive control: measureHold reads derivative columns");
  const a = placeFrame(state.scene.placing, ask.a);
  const b = placeFrame(state.scene.placing, ask.b);
  assert.ok(a.success && b.success);
  const rel = AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(a.value.at.rotation), AutoMovieGeometryVector3.subtract(b.value.at.position, a.value.at.position));
  const bounded = (part: "x" | "y" | "z"): number => {
    const row = rows.get(part);
    if (!row) return rel[part];
    const clamped = Math.min(row.asked.most, Math.max(row.asked.least, row.value));
    return part === "y" ? clamped : rel[part] + clamped - row.value;
  };
  const expected = AutoMovieGeometryVector3.add(a.value.at.position, AutoMovieGeometryQuaternion.rotateVector(a.value.at.rotation, { x: bounded("x"), y: bounded("y"), z: bounded("z") }));
  assert.ok(AutoMovieGeometryVector3.distance(target.position, expected) < 1e-12);
});
