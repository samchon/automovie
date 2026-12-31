import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsStagingPlaying } from "../../services/AutoMovieKinematicsStagingPlaying";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { bindPasses } from "../test/bindPasses";
import { drawChain } from "../test/drawChain";
import { prepareSolids } from "../test/prepareSolids";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import type { ISolvedSteps } from "./ISolvedSteps";
import { answerPose } from "./answerPose";
import { readState } from "./readState";
import { searchPose } from "./searchPose";
import { stateProblem } from "./stateProblem";
import { warmPose } from "./warmPose";

describe("Check dependent slides and driven limits under retiming and rotation", () => {
  const play = (staging: IAutoMovieStaging) => {
    const passes = bindPasses();
    const played = acceptStaged(AutoMovieKinematicsStagingPlaying.play({
      staging, passes, continues: null,
      rig: () => { throw new Error("The rigs are declared in place."); },
    }));
    const player = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: played.motion }));
    return {
      at(second: number, side: "left" | "right", body = 0) {
        const sample = player.read({ second, side, rates: true }).bodies[body];
        assert.ok(sample?.type === "present" && sample.rates);
        return sample;
      },
      findings: () => [...played.findings, ...AutoMovieKinematicsStagingPlaying.report(passes, played).findings],
    };
  };

  for (const sign of [1, -1])
    test(`a moving ${sign > 0 ? "lower" : "upper"} stop keeps both sides of the final key`, () => {
      const rig = drawChain("limb", [
        { length: 0.4 },
        { length: 0.3, freedom: {
          rangeBy: { coordinate: { of: "joint-1" }, rows: [-170, 170].map((at) => ({
            at, least: sign > 0 ? at : -170, most: sign > 0 ? 170 : at,
          })) },
        } },
      ]);
      for (const end of [1, 2]) {
        const { at, findings } = play({
          ...TRIAL_SETTING, id: "flex", end: atMoment("last"),
          bodies: [placeBody("limb", rig, {}, true)],
          statements: [
            momentAt("start", 0), momentAt("last", end),
            {
              type: "base", id: "bend", body: "limb", pace: { type: "keyed" },
              during: spanOf(atMoment("start"), atMoment("last")),
              keys: [
                { at: atMoment("start"), values: [{ of: "joint-1", value: 0, rate: 0 }] },
                { at: atMoment("last"), values: [{
                  of: "joint-1", value: 30 * sign, rate: 0, incoming: { value: 60 * sign, rate: 0 },
                }] },
              ],
            },
          ],
        });
        for (const side of ["left", "right"] as const) {
          const expected = sign * (side === "left" ? 60 : 30);
          const sample = at(end, side);
          near(sample.values[0]!, expected, 1e-9, "stated driver " + side);
          near(sample.values[1]!, expected, TRIAL_SETTING.tolerance.angle / 10, "moving stop " + side);
        }
        for (let i = 1; i < 32; ++i) {
          const t = i / 32;
          const sample = at(end * t, "right");
          const angle = sign * 60 * t * t * (3 - 2 * t);
          near(sample.values[1]!, angle, TRIAL_SETTING.tolerance.angle / 10, "limit between keys");
          near(sample.rates![1]!, sign * 360 * t * (1 - t) / end, 1e-8, "retimed joint rate");
        }
        assert.deepEqual(findings(), []);
      }
    });

  test("a bird leaves a rotating perch in the local forward direction", () => {
    const perch = drawChain("perch", [{ length: 0, direction: { x: 0, y: 1, z: 0 } }]);
    const bird: IAutoMovieRig = { type: "rig", id: "bird", links: [{ id: "bird", mass: null, solids: [] }], joints: [] };
    for (const end of [1, 2]) {
      const during = spanOf(atMoment("start"), atMoment("last"));
      const { at, findings } = play({
        ...TRIAL_SETTING, id: "depart", end: atMoment("last"),
        bodies: [placeBody("perch", perch, {}, true), placeBody("bird", bird)],
        statements: [
          momentAt("start", 0), momentAt("last", end),
          {
            type: "base", body: "perch", id: "turn", during, pace: { type: "keyed" },
            keys: [
              { at: atMoment("start"), values: [{ of: "joint-1", value: 0, rate: 0 }] },
              { at: atMoment("last"), values: [{ of: "joint-1", value: 90, rate: 0 }] },
            ],
          },
          {
            type: "base", body: "bird", id: "rise", during, pace: { type: "keyed" }, keys: [],
            root: { in: onBody("perch", "link-1"), keys: [
              { at: atMoment("start"), place: TRIAL_ORIGIN },
              { at: atMoment("last"), place: { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 1 } } },
            ] },
          },
        ],
      });
      const tip = at(end, "left", 1).frames;
      near(tip[0]!, 1, TRIAL_SETTING.tolerance.distance, "turned forward axis");
      near(tip[1]!, 1, TRIAL_SETTING.tolerance.distance, "height above perch");
      near(tip[2]!, 0, TRIAL_SETTING.tolerance.distance, "no world-forward remainder");
      const mid = at(end / 2, "right", 1).frames;
      near(mid[0]!, mid[2]!, TRIAL_SETTING.tolerance.distance, "45 degree turn");
      assert.ok(mid[1]! > 0 && mid[0]! > 0);
      assert.deepEqual(findings(), []);
    }
  });

  test("a rider clears the seat between keys on three coupled slides in either coordinate order", () => {
    const seat: IAutoMovieRig = {
      type: "rig", id: "seat", joints: [], materials: [{ id: "steel" }],
      links: [{ id: "seat", mass: null, solids: [
        { kind: "box", id: "pad", material: "steel", transform: TRIAL_ORIGIN, halfExtents: { x: 0.1, y: 0.1, z: 0.1 } },
      ] }],
    };
    for (const axis of ["x", "z"] as const) {
      const direction = { x: 0, y: 0, z: 0, [axis]: 1 };
      const rider = drawChain("rider", [1, 2, 3].map((i) => ({
        length: 0,
        motion: { type: "axes", axes: [
          { id: "out", motion: "slide", direction, range: { least: 0, most: 1 }, rest: 0 },
        ] },
        solids: i === 3 ? [{ id: "foot", kind: "sphere", material: "steel", radius: 0.05, transform: TRIAL_ORIGIN }] : [],
      })), { couplings: [2, 1].map((i) => ({
        type: "table", id: "drive" + i, leader: { of: "joint-" + i }, follower: { of: "joint-" + (i + 1) },
        rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 0.5 }],
      })) });
      for (const end of [1, 2]) {
        const during = spanOf(atMoment("start"), atMoment("last"));
        const { at, findings } = play({
          ...TRIAL_SETTING, id: "mount", end: atMoment("last"),
          bodies: [placeBody("rider", rider, { place: {
            ...TRIAL_ORIGIN, position: { x: 0, y: 0.2, z: 0, [axis]: -0.7 },
          } }, true), placeBody("seat", seat, {}, true)],
          statements: [
            momentAt("start", 0), momentAt("last", end),
            { type: "meeting", id: "gap", during, a: { bodies: ["rider"] }, b: { bodies: ["seat"] }, law: { type: "clear" } },
            {
              type: "base", id: "cross", body: "rider", during, pace: { type: "keyed" },
              keys: [
                { at: atMoment("start"), values: [{ of: "joint-1", value: 0, rate: 0 }] },
                { at: atMoment("last"), values: [{ of: "joint-1", value: 0.8, rate: 0 }] },
              ],
            },
          ],
        });
        let minimum = Infinity;
        for (let i = 0; i <= 32; ++i) {
          const t = i / 32;
          const sample = at(end * t, i === 32 ? "left" : "right");
          const along = sample.frames[21 + (axis === "x" ? 0 : 2)]!;
          near(along, 1.4 * t * t * (3 - 2 * t) - 0.7, TRIAL_SETTING.tolerance.distance, "foot travel");
          const dx = Math.max(0, Math.abs(along) - 0.1);
          const dy = sample.frames[22]! - 0.1;
          minimum = Math.min(minimum, Math.sqrt(dx * dx + dy * dy) - 0.05);
        }
        near(minimum, 0.05, TRIAL_SETTING.tolerance.distance, "minimum clearance midway");
        assert.deepEqual(findings(), []);
      }
    }
  });

  test("a free pelvis brings an arm to the wall with both joint values unspecified", () => {
    const stated = stateBodies({
      bodies: [{ rig: drawChain("reach", [{ length: 0.4 }, { length: 0.3 }]) }],
      statements: [
        wishFrame({ id: "wall", of: onBody("reach", "tip"), hold: { z: 1 } }),
      ],
    });
    const solved = acceptStaged(AutoMovieKinematicsPoseSolve.solve(askPose(stated)));
    const pelvis = solved.pose.bodies[0]!;
    assert.ok(pelvis.root.position.z >= 0.3 - TRIAL_SETTING.tolerance.distance);
    assert.equal(pelvis.values.length, 2);
    assert.ok(solved.answers.length > 0 && solved.answers.every(({ outcome }) => outcome.type === "met"));
  });

  test("five spheres that start below the ground leave it together in either body order", () => {
    const ball: IAutoMovieRig = {
      type: "rig", id: "ball", materials: [{ id: "steel" }], joints: [],
      links: [{ id: "ball", mass: null, solids: [
        { id: "round", kind: "sphere", material: "steel", radius: 0.1, transform: TRIAL_ORIGIN },
      ] }],
    };
    const floor: IAutoMovieRig = {
      ...ball, id: "floor", links: [{ id: "floor", mass: null, solids: [
        { id: "block", kind: "box", material: "steel", halfExtents: { x: 4, y: 1, z: 4 },
          transform: { ...TRIAL_ORIGIN, position: { x: 0, y: -1, z: 0 } } },
      ] }],
    };
    const balls = Array.from({ length: 5 }, (_, i) => ({
      id: "ball" + i, rig: ball, place: { ...TRIAL_ORIGIN, position: { x: i - 2, y: -0.01 * (i + 1), z: 0 } },
    }));
    for (const order of [balls, [...balls].reverse()]) {
      const stated = stateBodies({ bodies: [{ rig: floor, fixed: true }, ...order], statements: [] });
      const solids = prepareSolids(stated.staging, order.map(({ id }) => ({
        a: [id, "ball"], b: ["floor", "floor"], gap: 0,
      })));
      const solved = acceptStaged(AutoMovieKinematicsPoseSolve.solve(askPose(stated, { solids })));
      assert.equal(solved.pose.bodies.length, 5);
      for (const body of solved.pose.bodies)
        near(body.root.position.y, 0.1, TRIAL_SETTING.tolerance.distance, "sphere over the plane");
    }
  });
});

describe("Two links of one body that begin inside the gap between them", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 } as const;
  /** A trunk with an arm that hangs beside it, and a bin with a flap that hangs before it. */
  const BODIES = {
    person: {
      gap: 0.02, least: -80, shallow: -10, deep: -75, axis: { x: 0, y: 0, z: 1 }, pivot: { x: 0.23, y: 0, z: 0 },
      own: { kind: "capsule", id: "trunk", material: "any", radius: 0.15, halfLength: 0.3, transform: { rotation: still, position: { x: 0, y: -0.2, z: 0 } } },
      hung: { kind: "capsule", id: "arm", material: "any", radius: 0.04, halfLength: 0.15, transform: { rotation: still, position: { x: 0, y: -0.15, z: 0 } } },
      // The lower end of the arm, 0.23 m beside the axis of the trunk at its pivot, comes as near as 0.15 + 0.04 + 0.02 m.
      room: (turn: number): number => 0.23 + 0.3 * AutoMovieGeometryMath.sin(turn) - 0.21,
    },
    machine: {
      gap: 0.01, least: -80, shallow: -12, deep: -70, axis: { x: -1, y: 0, z: 0 }, pivot: { x: 0, y: 0.22, z: 0.26 },
      own: { kind: "box", id: "bin", material: "any", halfExtents: { x: 0.2, y: 0.2, z: 0.2 }, transform: { rotation: still, position: { x: 0, y: 0, z: 0 } } },
      hung: { kind: "box", id: "flap", material: "any", halfExtents: { x: 0.15, y: 0.15, z: 0.01 }, transform: { rotation: still, position: { x: 0, y: -0.15, z: 0 } } },
      // The inner edge of the flap's lower end comes as near as 0.01 m to the front of the bin at 0.2 m.
      room: (turn: number): number => 0.26 + 0.3 * AutoMovieGeometryMath.sin(turn) - 0.01 * AutoMovieGeometryMath.cos(turn) - 0.21,
    },
  } as const;
  for (const [name, { gap, least, axis, pivot, own, hung, room, ...begins }] of Object.entries(BODIES))
    for (const depth of ["shallow", "deep"] as const)
      test(`a ${name} leaves a ${depth} overlap on the side that its joint allows`, (): void => {
        const rig: IAutoMovieRig = {
          type: "rig", id: name, materials: [{ id: "any" }],
          links: [{ id: "own", mass: null, solids: [own] }, { id: "hung", mass: null, solids: [hung] }],
          joints: [{
            id: "hinge", parent: "own", child: "hung", frame: { position: pivot, rotation: still },
            motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: axis, range: { least, most: 120 }, rest: 0 }] },
          }],
        };
        const stated: stateBodies.IStated = stateBodies({ bodies: [{ rig, fixed: true, values: [{ of: "hinge", value: begins[depth] }] }], statements: [] });
        const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: [stated.staging.bodies[0]!.rig] }).value;
        const { state } = searchPose(stateProblem(askPose(stated, {
          habits: Int32Array.of(0), guess: stated.pose,
          solids: { ...prepared, slack: 0.0005, pairs: [{ pair: { type: "apart", a: 0, b: 1, gap }, statement: null, rank: 200 }] },
        })));
        const turn: number = state.pose.bodies[0]!.values[0]!;
        const left: number = room(turn * Math.PI / 180);
        assert.ok(room(begins[depth] * Math.PI / 180) < -0.02);
        assert.ok(left >= -0.001, `${name} stays ${-left} m inside the gap at ${turn} degrees`);
        // The least change that gives room is the one to take.
        assert.ok(left <= 0.005, `${name} goes ${left} m beyond the gap, to ${turn} degrees`);
      });
});

test("a resting arm finds the same posture whether the carriage under it is stated or rests too", (): void => {
  const lengths: readonly number[] = [0.28, 0.26, 0.07, 0.03, 0.02, 0.02];
  const arm: IAutoMovieRig = drawChain("arm", [
    { length: 0, motion: { type: "axes", axes: [{ id: "across", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] } },
    ...lengths.map((length) => ({ length })),
  ]);
  const stated: stateBodies.IStated = stateBodies({
    bodies: [{ rig: arm, fixed: true }],
    statements: [
      wishFrame({ id: "carriage", rank: 1, of: onBody("arm", "link-1"), hold: { z: 0 } }),
      wishFrame({ id: "tip", rank: 2, of: onBody("arm", "tip"), hold: { y: 0.3, z: 0.4 } }),
      wishFrame({ id: "hand", rank: 3, of: onBody("arm", "link-4"), hold: { y: 0.3, z: 0.26 } }),
    ],
  });
  const all: Int32Array = Int32Array.of(0, 1, 2, 3, 4, 5, 6);
  const [rests, runs] = [all, all.subarray(1)].map((habits) =>
    searchPose(stateProblem(askPose(stated, { habits, guess: stated.pose, rounds: 20 }))));
  const told: string = [rests!, runs!].map(({ rounds, state }) => `${rounds} rounds, ${Array.from(state.pose.bodies[0]!.values).join(" ")}, ${state.misses.map(({ most }) => most).join(" ")}`).join("; ");
  assert.ok(runs!.state.misses.every(({ most }) => most <= 1), told);
  runs!.state.pose.bodies[0]!.values.forEach((value, joint) =>
    assert.ok(Math.abs(value - rests!.state.pose.bodies[0]!.values[joint]!) <= 1, told));
});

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
    const reach = (blocked: boolean, conflict = false) => {
      const cart = drawChain("cart", [{
        length: 0.5,
        motion: { type: "axes", axes: [{
          id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -1, most: 1 }, rest: 0,
        }] },
      }]);
      const stated = stateBodies({
        bodies: [
          { rig: arm, fixed: true },
          { rig: sphere("target", -0.7, 0.2), fixed: true },
          { rig: sphere("stop", 0.2, 0.35), fixed: true },
          ...(conflict ? [{ rig: cart, fixed: true }] : []),
        ],
        statements: [{
          type: "goal", id: "gap", rank: 1,
          when: { type: "moment", at: { type: "instant", id: "start" } },
          aim: {
            type: "measure", tolerance: 0.001, within: { most: 0 },
            measure: { type: "clearance", a: { bodies: ["arm"] }, b: { bodies: ["target"] } },
          },
        }, ...(conflict ? [{
          ...goalOnValue({
            id: "outside", at: { type: "instant", id: "start" },
            body: "cart", of: "joint-1", axis: "along", value: 1.25, spread: 0,
          }),
          rank: 2,
        }] : [])],
      });
      const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({
        rigs: stated.staging.bodies.map(({ rig }) => rig),
      }).value;
      const pair = (body: number) => ({
        type: "apart" as const, a: prepared.first[0]! + 1, b: prepared.first[body]!, gap: 0,
      });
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
      const { state, stopped } = searchPose(problem);
      const answers = answerPose(problem, state, stopped);
      if (conflict)
        assert.equal(answers.find(({ statement }) => statement === stated.numbers.get("outside"))?.outcome.type, "impossible");
      const answer = answers.find(({ pair }) => pair === 0)!;
      assert.equal(answer.outcome.type, "nearest");
      return { angle: state.pose.bodies[0]!.values[0]!, outcome: answer.outcome };
    };
    const stopped = reach(true);
    assert.equal(stopped.angle, 0);
    const clear = reach(false);
    assert.ok(clear.outcome.remains.value < stopped.outcome.remains.value);
    assert.deepEqual(reach(true, true), stopped);
    assert.deepEqual(reach(false, true), clear);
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
