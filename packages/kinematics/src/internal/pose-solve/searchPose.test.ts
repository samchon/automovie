import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { wishFrame } from "../test/wishFrame";
import type { ISolvedSteps } from "./ISolvedSteps";
import { answerPose } from "./answerPose";
import { readState } from "./readState";
import { searchPose } from "./searchPose";
import { stateProblem } from "./stateProblem";
import { warmPose } from "./warmPose";

describe("searchPose at a stationary miss", (): void => {
  test("leaves a flat clearance plateau only along a clear sweep", (): void => {
    const rotation = { x: 0, y: 0, z: 0, w: 1 };
    const arm = drawChain("arm", [{
      length: 0.5,
      freedom: { range: { least: 0, most: 120 } },
      solids: [{
        kind: "capsule", id: "bar", material: "steel", radius: 0.04, halfLength: 0.25,
        transform: { rotation, position: { x: 0, y: 0.25, z: 0 } },
      }],
    }]);
    const sphere = (id: string, y: number, z: number): IAutoMovieRig => ({
      type: "rig", id, materials: arm.materials,
      links: [{
        id, mass: null, solids: [{
          kind: "sphere", id: "ball", material: "steel", radius: 0.05,
          transform: { rotation, position: { x: 0, y, z } },
        }],
      }],
    });
    const stated = stateBodies({
      bodies: [
        { rig: arm, fixed: true },
        { rig: sphere("target", -0.7, 0.2), fixed: true },
        { rig: sphere("stop", 0.2, 0.35), fixed: true },
      ],
      statements: [{
        type: "goal", id: "gap", rank: 1,
        when: { type: "moment", at: { type: "instant", id: "start" } },
        aim: {
          type: "measure", tolerance: 0.001, within: { most: 0 },
          measure: { type: "clearance", a: { bodies: ["arm"] }, b: { bodies: ["target"] } },
        },
      }],
    });
    const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({
      rigs: stated.staging.bodies.map(({ rig }) => rig),
    }).value;
    const pair = (body: number) => ({
      type: "apart" as const, a: prepared.first[0]! + 1, b: prepared.first[body]!, gap: 0,
    });
    const reach = (blocked: boolean) => {
      const problem = stateProblem(askPose(stated, {
        habits: Int32Array.of(0), guess: stated.pose, rounds: 20,
        solids: {
          ...prepared, slack: 0.0005,
          pairs: [
            { pair: pair(1), statement: stated.numbers.get("gap")!, rank: 1 },
            { pair: pair(1), statement: null, rank: 0 },
            ...(blocked ? [{ pair: pair(2), statement: null, rank: 0 }] : []),
          ],
        },
      }));
      const { state, settled } = searchPose(problem);
      const answer = answerPose(problem, state, settled).find(({ pair }) => pair === 0)!;
      assert.equal(answer.outcome.type, "nearest");
      return { angle: state.pose.bodies[0]!.values[0]!, outcome: answer.outcome };
    };
    const stopped = reach(true);
    assert.equal(stopped.angle, 0);
    const clear = reach(false);
    assert.ok(clear.outcome.remains.value < stopped.outcome.remains.value);
    assert.deepEqual(clear.outcome.against, [{
      type: "limit", body: "arm", part: "joint-1", field: "range",
      limit: { value: 120, unit: "deg" },
    }]);
  });

  test("folds parallel axes in multi-axis joints while a distal turn holds the tip level", (): void => {
    const rig: IAutoMovieRig = drawChain("linkage", [
      {
        length: 0.5,
        motion: {
          type: "axes",
          axes: [
            { id: "roll", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0 },
            { id: "pivot", motion: "turn", direction: { x: 0, y: 0, z: -1 }, range: { least: -90, most: 90 }, rest: 0 },
          ],
        },
      },
      { length: 0.5, direction: { x: 0, y: 0, z: 1 }, freedom: { range: { least: -150, most: 0 } } },
      { length: 0.25, direction: { x: 0, y: 0, z: -1 } },
    ], {
      ends: [{
        id: "reach", from: "base", site: "tip",
        rest: { position: { x: 0, y: 1.25, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        bend: { type: "toward", joint: "joint-2", direction: { x: -1, y: 0, z: 0 } },
      }],
    });
    const stated: stateBodies.IStated = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [wishFrame({
        id: "press", of: { type: "body", body: rig.id, frame: "tip" },
        hold: { x: 0, y: 1.05, turnZ: 0 },
      })],
    });
    const problem = stateProblem(askPose(stated, { habits: Int32Array.of(0, 1, 2, 3) }));
    const warmed = warmPose(problem, stated.pose);
    assert.ok(warmed);
    const result = readState(problem, warmed);
    assert.ok(result.misses[1]!.most <= 1, JSON.stringify(result.misses));
    assert.equal(warmed.bodies[0]!.values[0], 0);
    assert.ok(warmed.bodies[0]!.values[2]! < 0);
  });

  test("lowers the root while its higher-ranked tip stays pinned, skipping work at rest", (): void => {
    const sphere = (y: number) => ({
      kind: "sphere" as const, id: "bearing", material: "steel", radius: 0.1,
      transform: { position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    const rig: IAutoMovieRig = drawChain("carrier", [
      { length: 0.6 },
      { length: 0.4, solids: [sphere(0.4)], freedom: { range: { least: 0, most: 150 } } },
    ], {
      ends: [{
        id: "chain", from: "base", site: "tip",
        rest: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      }],
    });
    let bounds: number = 0;
    const solve = (height: number, supported: boolean = false): ISolvedSteps => {
      const stated: stateBodies.IStated = stateBodies({
        bodies: [{
          rig,
          place: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } },
        }, {
          fixed: true,
          rig: {
            type: "rig", id: "seat", materials: rig.materials,
            links: [{ id: "base", mass: null, solids: [sphere(-0.2005)] }],
          },
        }],
        statements: [
          wishFrame({
            id: "pin", of: { type: "body", body: rig.id, frame: "tip" },
            hold: { x: 0, y: 0, z: 0 }, rank: 1,
          }),
          wishFrame({
            id: "lower", of: { type: "body", body: rig.id },
            hold: { x: 0, y: height, z: 0 }, rank: 2,
          }),
        ],
      });
      const asked = askPose(stated);
      const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({
        rigs: stated.staging.bodies.map(({ rig }) => rig),
      }).value;
      const solved: ISolvedSteps = searchPose(stateProblem({
        ...asked,
        habits: Int32Array.from(asked.costs.keys()),
        guess: stated.pose,
        solids: supported ? {
          ...prepared, slack: 0.0005,
          pairs: [{
            pair: { type: "apart", a: prepared.first[0]! + 2, b: prepared.first[1]!, gap: 0 },
            statement: null, rank: 1,
          }],
        } : null,
        rounds: 20,
        boundReach: (request) => {
          ++bounds;
          return AutoMovieKinematicsReach.bound(request);
        },
      }));
      if (height === 1) assert.deepEqual(solved.state.pose, stated.pose);
      return solved;
    };
    assert.equal(solve(1).rounds, 0);
    assert.equal(bounds, 0);
    const lowered: ISolvedSteps = solve(0.8);
    assert.ok(lowered.state.misses.every(({ most }) => most <= 1), JSON.stringify(lowered.state.misses));
    assert.ok(lowered.state.pose.bodies[0]!.values[1]! > 0);
    assert.ok(bounds > 0);
    const seated = solve(0.8, true);
    assert.ok(seated.state.misses.every(({ most }) => most <= 1), JSON.stringify(seated.state.misses));
  });

  test("lifts a tip along its axis with a straight guess and no declared end", (): void => {
    const rig: IAutoMovieRig = drawChain("fold", [
      { length: 0.5 }, { length: 0.5 },
    ]);
    const stated: stateBodies.IStated = stateBodies({
      bodies: [{
        rig, fixed: true,
        place: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } },
      }],
      statements: [wishFrame({
        id: "lift", of: { type: "body", body: rig.id, frame: "tip" },
        hold: { y: 0.2, z: 0 },
      })],
    });
    const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({
      rigs: stated.staging.bodies.map(({ rig }) => rig),
    }).value;
    const solved: ISolvedSteps = searchPose(stateProblem(askPose(stated, {
      habits: Int32Array.of(0, 1),
      guess: stated.pose,
      solids: { ...prepared, pairs: [], slack: 0 },
      rounds: 20,
    })));
    assert.ok(solved.state.misses.every(({ most }) => most <= 1), JSON.stringify(solved.state.misses));
    assert.ok(Math.abs(solved.state.pose.bodies[0]!.values[1]!) > 0);
  });
});
