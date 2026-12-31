import type {
  IAutoMovieResolvedPose,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { checkMovement } from "../leg-solving/checkMovement";
import { finishMovement } from "../leg-solving/finishMovement";
import { firstWay } from "../leg-solving/firstWay";
import { playMovement } from "../leg-solving/playMovement";
import { resumeMovement } from "../leg-solving/resumeMovement";
import { layBase } from "../root-carrying/layBase";
import { setTimes } from "../schedule-setting/setTimes";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { joinSpan } from "../span-correcting/joinSpan";
import { bindPasses } from "../test/bindPasses";
import { drawChain } from "../test/drawChain";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBarLink } from "../test/trial/createBarLink";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { layWays } from "../way-playing/layWays";
import type { IApproachPlan } from "./IApproachPlan";
import type { IPosedTarget } from "./IPosedTarget";
import { layApproaches } from "./layApproaches";
import { leadTargets } from "./leadTargets";
import { planApproaches } from "./planApproaches";

describe("Dependency-gated movement replays in layApproaches", (): void => {
  test.each([-8, 8])("a resumed arm reaches an indirect target before release at entry rate %d", (rate) => {
    // Grip at the first hinge's tip. The second hinge can run out independently.
    const arm = createReachRig("arm", ["y", "x"], 0.8, 0);
    const tip = { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 0.8 } };
    const { timed, first } = prepare({
      ...TRIAL_SETTING, id: "indirect", end: atMoment("end"),
      bodies: [
        placeBody("arm", {
          ...arm,
          sites: [{ id: "tip", surface: { type: "point" }, on: { type: "link", id: "h0Link", frame: tip } }],
        }, {}, true),
        placeBody("load", createBlockRig({ id: "load", mass: 1, half: { x: 0.01, y: 0.01, z: 0.01 }, sites: [] })),
      ],
      statements: [
        momentAt("start", 0), momentAt("cut", 0.4), momentAt("contact", 0.7), momentAt("release", 0.9), momentAt("end", 1),
        { type: "relation", id: "grip", meet: "frames", a: onBody("arm", "tip"), b: onBody("load"),
          during: spanOf(atMoment("start"), atMoment("release")) },
        goalOnPlace("put", atMoment("contact"), onBody("load"), { x: 0, y: 0, z: 0.8 }),
      ],
    });
    const correction = {
      ...first.stated[0]!, place: null, attitude: null,
      coordinates: [lineCurve("scalar", 0, 1, [0], [rate]), lineCurve("scalar", 0, 1, [0], [-rate])],
    };
    const prior = valueOf(playMovement(timed, { ...first, corrections: [correction] }));
    const bodies = new Set([0, 1]);
    const finished = finishMovement(prior, bodies, 0.4);
    const later = { ...timed, begin: timed.schedule.seconds.indexOf(0.4) };
    const resumed = valueOf(resumeMovement(later, valueOf(layBase(timed)), { bodies, finished, loose: [] }));
    const statement = timed.staging.statements.findIndex(({ statement }) => statement.id === "put");
    const laid = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
    const target = { ...makeTarget(0.7, [statement], [], { bodies: [{
      body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0, 0), rates: new Float64Array(2), velocity: null,
    }] }), open: laid, laid };
    const { movement } = valueOf(layApproaches(later, resumed, [target], [{
      body: 0, freedom: 0, start: 0.4, until: 1, stands: false, paced: null,
      meets: [{ target: 0, statement, isBeginStated: true, beside: [],
        time: { begin: 0.4, peak: 0.5, share: null, stop: null } }],
    }]));
    const read = (source: IMovement, second: number, side: "left" | "right") => valueOf(readPose({
      passes: later.passes, staging: later.staging, pieces: source.pieces, bodies: [0], second, side,
    })).bodies[0]!;
    for (const side of ["left", "right"] as const) {
      const entry = read(movement, 0.4, side);
      near(entry.values[0]!, 0.4 * rate, 1e-10, "entry value");
      near(entry.rates![0]!, rate, 1e-10, "entry rate");
      const contact = read(movement, 0.7, side);
      const fading = read(resumed, 0.7, side);
      assert.notEqual(fading.values[0], 0);
      assert.equal(contact.values[1], fading.values[1]);
      assert.equal(contact.rates![1], fading.rates![1]);
      near(contact.values[0]!, 0, 1e-10, "target value");
      near(contact.rates![0]!, 0, 1e-10, "target rate");
      const load = valueOf(readPose({
        passes: later.passes, staging: later.staging, pieces: movement.pieces, bodies: [1], second: 0.7, side,
      })).bodies[0]!;
      for (const axis of ["x", "y", "z"] as const)
        near(load.root.position[axis], tip.position[axis], 1e-10, "held load " + axis);
    }
  });

  test("a repeated solved coordinate rests after cancellation without erasing a different target", () => {
    const held = 1e-9;
    for (const end of [held, held + 2 ** -48]) {
      const values = [15, held, end];
      const times = [0.4, 1, 1.6];
      const { timed, first } = prepare({
        ...TRIAL_SETTING, id: "stop", end: atMoment("at2"),
        bodies: [placeBody("bar", createRowRig("row", ["joint"]), {}, true)],
        statements: [
          ...times.map((second, i) => momentAt("at" + i, second)),
          ...values.map((value, i) => goalOnValue({
            id: "turn" + i, body: "bar", of: "joint", axis: "turn", at: atMoment("at" + i), value, spread: 0,
          })),
        ],
      });
      const open = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
      const goals = values.map((_, i) => timed.staging.statements.findIndex(({ statement }) => statement.id === "turn" + i));
      const targets = values.map((value, i) => ({
        ...makeTarget(times[i]!, [goals[i]!], [], { bodies: [{
          body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(value), rates: null, velocity: null,
        }] }),
        open, laid: open,
      }));
      const meet = (target: number): IApproachPlan.IMeet => ({
        target, statement: goals[target]!, isBeginStated: true, beside: [],
        time: { begin: times[target - 1] ?? 0, peak: 0.5, share: null, stop: null },
      });
      const axis = { body: 0, freedom: 0, stands: true, paced: null };
      const { movement } = valueOf(layApproaches(timed, first, targets, [
        { ...axis, start: 0, until: 1, meets: [meet(0), meet(1)] },
        { ...axis, start: 1, until: 1.6, meets: [meet(2)] },
      ]));
      const read = (second: number) => valueOf(readPose({
        passes: timed.passes, staging: timed.staging, pieces: movement.pieces, bodies: [0], second, side: "left",
      })).bodies[0]!;
      if (end === held) {
        assert.equal(read(1.3).values[0], held);
        assert.equal(read(1.3).rates![0], 0);
      } else assert.notEqual(read(1.3).rates![0], 0);
      assert.equal(read(1.6).values[0], end);
    }
  });

  test.each([1, 16, 32])("%d independent hinges go back to a base in one fold", (count): void => {
    const hinges = Array.from({ length: count }, (_, index) => `joint${index}`);
    const { first, timed } = prepare({
      ...TRIAL_SETTING, id: "return", end: atMoment("end"),
      bodies: [placeBody("bar", createRowRig("row", hinges), {}, true)],
      statements: [
        momentAt("start", 0), momentAt("target", 1), momentAt("end", 3),
        {
          type: "base", id: "rest", body: "bar", pace: { type: "keyed" }, ramp: 0.5,
          during: spanOf(atMoment("target"), atMoment("end")),
          keys: ["target", "end"].map((name, index) => ({
            at: atMoment(name), values: hinges.map((of) => ({ of, value: 2 * index, rate: 0 })),
          })),
        },
        ...hinges.map((of) => ({
          ...goalOnValue({ id: `turn-${of}`, body: "bar", axis: "turn", of, at: atMoment("target"), value: 10, spread: 0 }),
          approach: { from: atMoment("start") },
        })),
      ],
    });
    const ids = hinges.map((of) => timed.staging.statements.findIndex(({ statement }) => statement.id === `turn-${of}`));
    const open = [{ body: 0, root: false, coordinates: Int32Array.from(hinges.keys()) }];
    const target = { ...makeTarget(1, ids, [], { bodies: [{
      body: 0, root: TRIAL_ORIGIN, values: new Float64Array(count).fill(10), rates: new Float64Array(count), velocity: null,
    }] }), open, laid: open };
    const plans = ids.map((statement, freedom): IApproachPlan => ({
      body: 0, freedom, start: 0, until: 1, stands: true, paced: null,
      meets: [{ target: 0, statement, time: { begin: 0, peak: 0.5, share: null, stop: null }, isBeginStated: true, beside: [] }],
    }));
    const folds: number[][] = [];
    const passes: IPasses = {
      ...timed.passes,
      foldMotion(props) {
        if (props.corrections.length > 0)
          folds.push(props.corrections.map(({ coordinates }) => coordinates.filter((one) => one !== null).length));
        return timed.passes.foldMotion(props);
      },
    };
    const { movement } = valueOf(layApproaches({ ...timed, passes }, first, [target], plans));
    assert.deepEqual(folds, [[count]]);
    for (const side of ["left", "right"] as const)
      for (const [second, expected] of [[1, 10], [2, 1]] as const) {
        const posed = valueOf(readPose({ passes, staging: timed.staging, pieces: movement.pieces, bodies: [0], second, side }));
        for (const value of posed.bodies[0]!.values) near(value, expected, 1e-8, `${second} ${side}`);
      }
  });

  test.each([10, -10])("a moving holder joined by another keeps the root rate through both cuts at %d", (rate) => {
    const times = ["begin", "join", "leave", "end"];
    const pins = [{ id: "upper", y: 0.06 }, { id: "lower", y: -0.06 }];
    const arm = 0.4;
    const frame = (y: number, z: number) => ({ ...TRIAL_ORIGIN, position: { x: 0, y, z } });
    const value = (time: number) => ({ of: "h0", axis: "turn", rate, value: rate * time });
    for (const both of [false, true]) {
      const { timed, first } = prepare({
        ...TRIAL_SETTING, id: "transfer", end: atMoment("end"),
        bodies: [
          ...pins.map(({ id, y }) => placeBody(id, createReachRig(id, ["y"], arm, 0), {
            place: frame(y, 0), values: [value(0)],
          }, true)),
          placeBody("bar", createBlockRig({
            id: "bar", mass: 0.5, half: { x: 0.02, y: 0.06, z: 0.04 },
            sites: pins.map(({ id, y }) => ({ id, frame: frame(y, 0) })),
          }), {
            place: frame(0, arm),
            velocity: { linear: { x: arm * rate * Math.PI / 180, y: 0, z: 0 }, angular: { x: 0, y: rate, z: 0 } },
          }),
        ],
        statements: [
          ...times.map((id, i) => momentAt(id, i)),
          ...pins.map(({ id }) => ({
            type: "keys" as const, id: "keys-" + id, body: id, pace: { type: "keyed" as const },
            keys: times.map((name, i) => ({ at: atMoment(name), values: [value(i)] })),
          })),
          ...pins.slice(0, both ? 2 : 1).map(({ id }, i) => ({
            type: "relation" as const, meet: "frames" as const, id: "grasp-" + id,
            during: spanOf(atMoment(i === 0 ? "begin" : "join"), atMoment(i === 0 && both ? "leave" : "end")),
            a: onBody(id, "tip"), b: onBody("bar", id),
          })),
        ],
      });
      let movement = first;
      for (const step of timed.steps.keys())
        movement = leadTargets(timed, movement, step).movement;
      for (const second of [1, 2])
        for (const side of ["left", "right"] as const) {
          const state = valueOf(readPose({
            passes: timed.passes, staging: timed.staging, pieces: movement.pieces, bodies: [0, 1, 2], second, side,
          })).bodies;
          const where = `${both ? "shared" : "single"} at ${second} on the ${side}`;
          for (const arm of state.slice(0, 2))
            near(arm.rates![0]!, rate, 1e-6, "arm rate " + where);
          near(state[2]!.velocity!.angular.y, rate, 1e-6, "bar rate " + where);
        }
      // Move both tips together inside their overlap. Solving the tool as
      // well must not apply the same displacement a second time.
      if (both) {
        const second = 1.5;
        const read = (motion: IMovement) => valueOf(readPose({
          passes: timed.passes, staging: timed.staging, pieces: motion.pieces,
          bodies: [0, 1, 2], second, side: "right",
        }));
        const desired = read(movement).bodies.map((one) =>
          one.body === 2 ? one : { ...one, values: Float64Array.of(rate * (second + 0.1)) });
        const joints = [0, 1].map((body) => ({ body, root: false, coordinates: Int32Array.of(0) }));
        const move = (pose: IAutoMovieResolvedPose, root: boolean) => {
          const joined = joinSpan(timed, {
            interval: { start: 1, end: 2 }, violated: { start: second, end: second },
            unknowns: root ? [...joints, { body: 2, root: true, coordinates: new Int32Array() }] : joints,
          }, movement.pieces, [{ second, pose, asked: [], parts: [] }], movement);
          assert.deepEqual(joined.findings, []);
          return read(valueOf(playMovement(timed, {
            ...movement, corrections: [...movement.corrections, ...joined.corrections],
          })));
        };
        const shifted = move({ bodies: desired }, false);
        const together = move(shifted, true);
        const expected = shifted.bodies[2]!.root.position.x;
        assert.ok(Math.abs(expected - desired[2]!.root.position.x) > TRIAL_SETTING.tolerance.distance);
        near(together.bodies[2]!.root.position.x, expected, 1e-6, "shared displacement");
      }
    }
  });

  test.each([-1, 1])("a later approach does not remove a solved terminal correction in direction %d", (sign) => {
    const { timed, first } = prepare({
      ...TRIAL_SETTING, id: "held-end", end: atMoment("end"),
      bodies: [placeBody("arm", drawChain("rod", [{ length: 0.45 }]), {}, true)],
      statements: [
        momentAt("start", 0), momentAt("begin", 1), momentAt("next", 2), momentAt("end", 3),
        {
          type: "goal", id: "later", when: { type: "moment", at: atMoment("next") },
          aim: { type: "measure", measure: { type: "coordinate", coordinate: { body: "arm", of: "joint-1" } },
            within: { least: 0, most: 0 } },
          approach: { from: atMoment("begin") },
        },
      ],
    });
    const pose = (angle: number): IAutoMovieResolvedPose => ({
      bodies: [{
        body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(angle), rates: Float64Array.of(0),
        velocity: { linear: TRIAL_ORIGIN.position, angular: TRIAL_ORIGIN.position },
      }],
    });
    const open = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
    const correction = joinSpan(timed, {
      interval: { start: 0, end: 3 }, violated: { start: 1, end: 3 }, unknowns: open,
    }, first.pieces, [
      { second: 1, pose: pose(-sign * 10), asked: [], parts: [] },
      { second: 3, pose: pose(sign * 10), asked: [], parts: [] },
    ], first);
    assert.deepEqual(correction.findings, []);
    const corrected = valueOf(playMovement(timed, { ...first, corrections: correction.corrections }));
    const index = timed.staging.statements.findIndex(({ statement }) => statement.id === "later");
    const target = { ...makeTarget(2, [index], [], pose(0)), open, laid: open };
    const { movement } = valueOf(layApproaches(timed, corrected, [target], [{
      body: 0, freedom: 0, start: 1, until: 3, stands: true, paced: null,
      meets: [{
        target: 0, statement: index, time: { begin: 1, peak: 0.5, share: null, stop: null },
        isBeginStated: true, beside: [],
      }],
    }]));
    // The earlier cubic already crosses the newly requested point.
    // Its terminal value is a solved angle, not a return to the base.
    for (const { pieces } of [corrected, movement])
      for (const second of [1, 2, 3]) {
        const state = valueOf(readPose({
          passes: timed.passes, staging: timed.staging, pieces, bodies: [0], second, side: "left",
        })).bodies[0]!;
        near(state.values[0]!, (second - 2) * sign * 10, 1e-9, `at ${second}`);
      }
  });

  test.each([0.5, 2])("the checked and timed pieces agree on the two sides of a keyed stop at %d", (end) => {
    const failures: string[] = [];
    for (const sign of [-1, 1]) {
      const turn = (value: number) => ({ of: "joint-1", axis: "turn", value: sign * value, rate: sign * 10 / end });
      const { timed, first } = prepare({
        ...TRIAL_SETTING, id: "clock-boundary", end: atMoment("end"),
        bodies: [placeBody("link", drawChain("pivot", [{ length: 0.4 }]), { values: [turn(0)] }, true)],
        statements: [
          momentAt("start", 0), momentAt("half", end / 2), momentAt("end", end),
          {
            type: "keys", id: "turn", body: "link", pace: { type: "keyed" },
            keys: ["start", "half", "end"].map((name, i) => ({ at: atMoment(name), values: [turn(5 * i)] })),
          },
          {
            type: "goal", id: "band", when: spanOf(atMoment("half"), atMoment("end")),
            aim: {
              type: "measure", measure: { type: "coordinate", coordinate: { body: "link", of: "joint-1", axis: "turn" } },
              within: { least: -30, most: 30 },
            },
          },
        ],
      });
      const { movement } = leadTargets(timed, first, 0);
      const { pieces, checked, timing } = valueOf(checkMovement(timed, movement, null, null));
      assert.deepEqual(timing.violations, checked.violations);
      for (const [stage, tracks] of [["planned", movement.pieces], ["checked", pieces]] as const)
        for (const second of [end / 2, end * 0.75, end])
          for (const side of ["left", "right"] as const) {
            const pose = valueOf(readPose({
              passes: timed.passes, staging: timed.staging, pieces: tracks, bodies: [0], second, side,
            })).bodies[0]!;
            const rate = second === end && side === "right" ? 0 : sign * 10 / end;
            if (!(Math.abs(pose.rates![0]! - rate) <= 1e-6 && Math.abs(pose.values[0]! - sign * 10 * second / end) <= 1e-6))
              failures.push(`${stage} ${second} ${side} got ${pose.values[0]}, ${pose.rates![0]} expected rate ${rate}`);
          }
    }
    assert.deepEqual(failures, []);
  });

  test.each([10, -10, 0])("a compatible bound keeps the keyed pace through its start at %d degrees per second", (rate) => {
    const failures: string[] = [];
    const names = ["start", "bound", "end"] as const;
    for (const mode of ["alone", "instant", "interval"] as const) {
      const hinge = (second: number) => ({ of: "joint-1", axis: "turn", value: second * rate, rate });
      const { timed, first } = prepare({
        ...TRIAL_SETTING, id: "through-bound", end: atMoment("end"),
        bodies: [placeBody("chain", drawChain("hinge", [{ length: 0.45 }]), { values: [hinge(0)] }, true)],
        statements: [
          ...names.map((name, second) => momentAt(name, second)),
          {
            type: "keys", id: "motion", body: "chain", pace: { type: "keyed" },
            keys: names.map((name, second) => ({ at: atMoment(name), values: [hinge(second)] })),
          },
          ...(mode === "alone" ? [] : [{
            type: "goal" as const, id: "inside",
            when: mode === "instant" ? { type: "moment" as const, at: atMoment("bound") } : spanOf(atMoment("bound"), atMoment("end")),
            aim: {
              type: "measure" as const,
              measure: { type: "coordinate" as const, coordinate: { body: "chain", of: "joint-1", axis: "turn" } },
              within: { least: -30, most: 30 },
            },
          }]),
        ],
      });
      const { movement, plans } = leadTargets(timed, first, 0);
      const runs = plans.map(({ start, stands, paced }) => [start, stands, paced?.statement]);
      for (const second of [0.5, 1, 1.5, 2])
        for (const side of ["left", "right"] as const) {
          const read = valueOf(readPose({
            passes: timed.passes, staging: timed.staging, pieces: movement.pieces, bodies: [0], second, side,
          })).bodies[0]!;
          // A staged curve is constant outside its final interval.
          const expectedRate = second === timed.schedule.seconds[1] && side === "right" ? 0 : rate;
          if (!(Math.abs(read.values[0]! - second * rate) <= 1e-6 && Math.abs(read.rates![0]! - expectedRate) <= 1e-6))
            failures.push(`${mode} ${second} ${side} got ${read.values[0]}, ${read.rates![0]} under ${JSON.stringify(runs)}`);
        }
    }
    assert.deepEqual(failures, []);
  });

  test.each([
    { root: false, sign: 1 }, { root: false, sign: -1 },
    { root: true, sign: 1 }, { root: true, sign: -1 },
  ])("a later approach preserves earlier corrections only where it must, root=$root sign=$sign", ({ root, sign }) => {
    const { timed, first } = prepare({
      ...TRIAL_SETTING, id: "next-target", end: atMoment("end"),
      bodies: [placeBody("rod", drawChain("linkage", [{ length: 0.4 }, { length: 0.3 }]), {}, !root)],
      statements: [
        momentAt("begin", 0), momentAt("release", 1), momentAt("next", 2), momentAt("back", 3), momentAt("end", 4),
        ...(["next", "back"] as const).map((id, i) => ({
          ...(root
            ? goalOnPlace(id + "-target", atMoment(id), onBody("rod"), { x: 0, y: sign * (i + 1) / 10, z: 0 })
            : {
                type: "goal" as const, id: id + "-target", when: { type: "moment" as const, at: atMoment(id) },
                aim: {
                  type: "measure" as const,
                  measure: { type: "coordinate" as const, coordinate: { body: "rod", of: "joint-1" } },
                  within: { least: -sign * i * 10, most: -sign * i * 10 },
                },
              }),
          approach: { from: atMoment(i === 0 ? "release" : "next") },
        })),
      ],
    });
    const make = (turn: number, y: number, other: number): IAutoMovieResolvedPose => ({
      bodies: [{
        body: 0, root: { ...TRIAL_ORIGIN, position: { x: 0, y, z: 0 } },
        values: Float64Array.of(turn, other), rates: new Float64Array(2),
        velocity: { linear: TRIAL_ORIGIN.position, angular: TRIAL_ORIGIN.position },
      }],
    });
    // An earlier correction of the same body has one component on the
    // approaching freedom and another on a joint the approach never writes.
    const joined = joinSpan(timed, {
      interval: { start: 0, end: 4 }, violated: { start: 1, end: 1 },
      unknowns: [{ body: 0, root, coordinates: root ? Int32Array.of(1) : Int32Array.of(0, 1) }],
    }, first.pieces, [{
      second: 1, pose: make(root ? 0 : sign * 27, root ? sign * 0.27 : 0, 12), asked: [], parts: [],
    }], first);
    assert.deepEqual(joined.findings, []);
    const previous = valueOf(playMovement(timed, { ...first, corrections: joined.corrections }));
    const open = [{ body: 0, root, coordinates: root ? new Int32Array() : Int32Array.of(0) }];
    const targets = ["next", "back"].map((id, i): IPosedTarget => {
      const index = timed.staging.statements.findIndex(({ statement }) => "id" in statement && statement.id === id + "-target");
      assert.ok(index >= 0);
      return {
        ...makeTarget(i + 2, [index], root ? [0] : [], make(root ? 0 : -sign * i * 10, root ? sign * (i + 1) / 10 : 0, 0)),
        open, laid: open,
      };
    });
    const plans = targets.map(({ statements, second }, target): IApproachPlan => ({
      body: 0, freedom: root ? "root" : 0,
      start: second - 1, until: target === 0 ? second : 4, stands: true, paced: null,
      meets: [{
        target, statement: statements[0]!, time: { begin: second - 1, peak: 0.5, share: null, stop: null },
        isBeginStated: true, beside: [],
      }],
    }));
    const read = (movement: IMovement, second: number, side: "left" | "right") =>
      valueOf(readPose({ passes: timed.passes, staging: timed.staging, pieces: movement.pieces, bodies: [0], second, side })).bodies[0]!;
    const misses: string[] = [];
    const check = (actual: number, expected: number, tolerance: number, where: string): void => {
      if (!(Math.abs(actual - expected) <= tolerance))
        misses.push(`${where}: ${actual} instead of ${expected} within ${tolerance}`);
    };
    for (const start of [first, previous]) {
      const { movement } = valueOf(layApproaches(timed, start, targets, plans));
      for (const side of ["left", "right"] as const)
        for (const second of [0.5, 1, 1.5, 2, 2.5, 3, 4]) {
          const before = read(start, second, side);
          const after = read(movement, second, side);
          const where = `${second} ${side} ${start === first ? "bare" : "corrected"}`;
          check(after.values[1]!, before.values[1]!, 1e-9, "other angle " + where);
          check(after.rates![1]!, before.rates![1]!, 1e-9, "other rate " + where);
          if (second > 1 && second !== 2 && second !== 3 && second !== 4) continue;
          const target = second <= 1 ? before : targets[second === 2 ? 0 : 1]!.knot.pose.bodies[0]!;
          check(root ? after.root.position.y : after.values[0]!, root ? target.root.position.y : target.values[0]!, 1e-9, "place " + where);
          check(root ? after.velocity!.linear.y : after.rates![0]!, root ? target.velocity!.linear.y : target.rates![0]!, 1e-9, "speed " + where);
        }
    }
    assert.deepEqual(misses, []);
  });

  test.each([1, -1])("a hinge goes by the least acceleration where the eased way would pass its limit, in direction %d", (sign): void => {
    const [way, seconds] = [49.09, 0.2];
    // From rest to rest the speed rises evenly to twice the mean one at half of the time, so a tenth of the time gives 0.4 of the mean one.
    const early: number = (0.4 * sign * way) / seconds;
    const rateIn = (acceleration: number): number => {
      const arm: IAutoMovieRig = createReachRig("arm", ["x"], 1, 0);
      const { timed, first } = prepare({
        ...TRIAL_SETTING, id: "fast", end: atMoment("end"),
        bodies: [placeBody("arm", {
          ...arm, joints: arm.joints!.map((joint) => ({
            ...joint, motion: joint.motion.type === "axes" ? { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, acceleration })) } : joint.motion,
          })),
        }, {}, true)],
        statements: [
          momentAt("begin", 0), momentAt("end", seconds),
          { ...goalOnValue({ id: "there", at: atMoment("end"), body: "arm", of: "h0", axis: "turn", value: sign * way, spread: 0 }), approach: { from: atMoment("begin") } },
        ],
      });
      const { movement } = leadTargets(timed, first, 0);
      const { value } = readPose({ passes: timed.passes, staging: timed.staging, pieces: movement.pieces, bodies: [0], second: seconds / 10, side: "left" });
      return value!.bodies[0]!.rates![0]!;
    };
    near(rateIn(7200), early, 1e-6 * way, "rate after a tenth of the time");
    // Without need the acceleration rises from zero, so it is slower there.
    assert.ok(Math.abs(rateIn(20000)) < 0.6 * Math.abs(early));
  });

  test("independent bodies each meet every target of a row", (): void => {
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "independent-roots", end: atMoment("t3"),
      bodies: [
        placeBody("a", createBlockRig({ id: "a", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }), {
          place: { position: { x: 0, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        }),
        placeBody("b", createBlockRig({ id: "b", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }), {
          place: { position: { x: 2, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        }),
      ],
      statements: [
        momentAt("t0", 0), momentAt("t1", 0.5), momentAt("t2", 1.0), momentAt("t3", 1.5),
        { ...goalOnPlace("a1", atMoment("t1"), onBody("a"), { x: 0, y: 1, z: 0 }), approach: { from: atMoment("t0") } },
        { ...goalOnPlace("b1", atMoment("t1"), onBody("b"), { x: 2, y: 1, z: 0 }), approach: { from: atMoment("t0") } },
        { ...goalOnPlace("a2", atMoment("t2"), onBody("a"), { x: 0, y: 2, z: 0 }), approach: { from: atMoment("t1") } },
        { ...goalOnPlace("b2", atMoment("t2"), onBody("b"), { x: 2, y: 2, z: 0 }), approach: { from: atMoment("t1") } },
        { ...goalOnPlace("a3", atMoment("t3"), onBody("a"), { x: 0, y: 3, z: 0 }), approach: { from: atMoment("t2") } },
        { ...goalOnPlace("b3", atMoment("t3"), onBody("b"), { x: 2, y: 3, z: 0 }), approach: { from: atMoment("t2") } },
      ],
    };
    const { timed, first } = prepare(staging);
    const makePose = (ay: number, by: number): IAutoMovieResolvedPose => ({
      bodies: [
        { body: 0, root: { position: { x: 0, y: ay, z: 0 }, rotation: TRIAL_ORIGIN.rotation }, values: new Float64Array(), velocity: null, rates: null },
        { body: 1, root: { position: { x: 2, y: by, z: 0 }, rotation: TRIAL_ORIGIN.rotation }, values: new Float64Array(), velocity: null, rates: null },
      ],
    });
    const stmt = (id: string): number => timed.staging.statements.findIndex(({ statement }) => "id" in statement && statement.id === id);
    const targets: readonly IPosedTarget[] = [
      makeTarget(0.5, [stmt("a1"), stmt("b1")], [0, 1], makePose(1, 1)),
      makeTarget(1.0, [stmt("a2"), stmt("b2")], [0, 1], makePose(2, 2)),
      makeTarget(1.5, [stmt("a3"), stmt("b3")], [0, 1], makePose(3, 3)),
    ];
    const plans: readonly IApproachPlan[] = planApproaches(timed, 0, targets);
    const laid = valueOf(layApproaches(timed, first, targets, plans));
    for (const [second, expectedY] of [[0.5, 1], [1.0, 2], [1.5, 3]] as const) {
      const sample = valueOf(readPose({ passes: timed.passes, staging: timed.staging, pieces: laid.movement.pieces, bodies: [0, 1], second, side: "left" }));
      near(sample.bodies[0]!.root.position.y, expectedY, 1e-4, `body a at ${second}`);
      near(sample.bodies[1]!.root.position.y, expectedY, 1e-4, `body b at ${second}`);
    }
  });

  test("a body that asks where it is let go lays none that it does not hang on, and a way laid again as it was keeps its curves", (): void => {
    const arm = createReachRig("arm", ["x"], 1, 0);
    const load = createBlockRig({ id: "load", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 0.5, sites: [] });
    const at = (x: number, z: number) => ({ place: { ...TRIAL_ORIGIN, position: { x, y: 0, z } } });
    const { timed, first } = prepare({
      ...TRIAL_SETTING, id: "beside", end: atMoment("t3"),
      bodies: [
        placeBody("arm", arm, at(0, 0), true), placeBody("thing", load, at(0, 1)),
        placeBody("other", arm, at(3, 0), true), placeBody("weight", load, at(3, 1)),
      ],
      statements: [
        momentAt("t0", 0), momentAt("t1", 0.5), momentAt("t2", 0.75), momentAt("t3", 1.5),
        ...([["arm", "thing", "t1"], ["other", "weight", "t3"]] as const).map(([a, b, until]) => ({
          type: "relation" as const, id: "holds-" + b, during: spanOf(atMoment("t0"), atMoment(until)), meet: "frames" as const, a: onBody(a, "tip"), b: onBody(b),
        })),
        // The arm beside rests between its two ways, so the second one is laid behind the release of the thing.
        ...([["arm", "t0", "t1"], ["other", "t0", "t1"], ["other", "t2", "t3"]] as const).map(([body, from, to]) => ({
          ...goalOnValue({ id: `${body}-${to}`, at: atMoment(to), body, of: "h0", axis: "turn", value: 0, spread: 180 }), approach: { from: atMoment(from) },
        })),
        { ...goalOnPlace("out", atMoment("t3"), onBody("thing"), { x: 0, y: 1, z: 1.5 }), approach: { from: atMoment("t1") } },
      ],
    });
    const statement = (id: string): number => timed.staging.statements.findIndex((one) => "id" in one.statement && one.statement.id === id);
    const targetsFor = (last: number): readonly IPosedTarget[] => ([
      [0.5, ["arm-t1", "other-t1"], [0, 2], -45, -20], [1.5, ["other-t3", "out"], [2, 1], -45, last],
    ] as const).map(([second, ids, moved, own, other]): IPosedTarget => {
      const open = moved.map((body) => ({ body, root: body === 1, coordinates: body === 1 ? new Int32Array() : Int32Array.of(0) }));
      const pose: IAutoMovieResolvedPose = {
        bodies: [own, null, other, null].map((value, body) => ({
          body, root: { ...TRIAL_ORIGIN, position: { x: body < 2 ? 0 : 3, y: body === 1 ? 1 : 0, z: body === 1 ? 1.5 : 0 } },
          values: value === null ? new Float64Array() : Float64Array.of(value), velocity: null, rates: null,
        })),
      };
      return { ...makeTarget(second, ids.map(statement), moved.filter((body) => body === 1), pose), open, laid: open };
    });
    const targets = targetsFor(-60);
    const plans = planApproaches(timed, 0, targets);
    // A correction that changes nothing is folded each time the joints of its arm are played.
    const corrected: IMovement = valueOf(playMovement(timed, {
      ...first, corrections: [{
        body: 2, interval: { start: 0.1, end: 0.4 }, holder: -1, place: null, attitude: null,
        coordinates: [standCurve("scalar", [0], { start: 0.1, end: 0.4 })], still: new Float64Array(1),
      }],
    }));
    const layWith = (chosen: readonly IApproachPlan[], through: readonly IPosedTarget[], before?: IMovement) => {
      let folds: number = 0;
      const passes: IPasses = {
        ...timed.passes, foldMotion: (props) => {
          if (props.corrections.some(({ body }) => body === 2)) ++folds;
          return timed.passes.foldMotion(props);
        },
      };
      const { movement } = valueOf(layApproaches({ ...timed, passes }, corrected, through, chosen, [], undefined, before));
      return { folds, movement };
    };
    const alone = layWith(plans.filter(({ body }) => body !== 1), targets);
    const whole = layWith(plans, targets);
    assert.deepEqual([alone.folds, whole.folds], [1, 1]);
    const again = layWith(plans, targetsFor(-30), whole.movement);
    const piecesOf = ({ pieces }: IMovement, body: number) => pieces.filter((one) => one.body === body);
    for (const body of [0, 1])
      assert.ok(piecesOf(again.movement, body).every((one, index) => one === piecesOf(whole.movement, body)[index]), `body ${body} is made once`);
    assert.notEqual(piecesOf(again.movement, 2)[0], piecesOf(whole.movement, 2)[0]);
    assert.deepEqual(again.movement.pieces, layWith(plans, targetsFor(-30)).movement.pieces);
  });

  test("a carried body sets off from where its moved holder lets it go", (): void => {
    const armRig: IAutoMovieRig = {
      type: "rig", id: "arm",
      materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        createBarLink({ id: "base", from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0.2, z: 0 }, radius: 0.05, material: "surface", mass: 5, centre: 0.5, gyration: 0.3 }),
        createBarLink({ id: "link", from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 1 }, radius: 0.04, material: "surface", mass: 1, centre: 0.5, gyration: 0.3 }),
      ],
      joints: [{
        id: "lift", parent: "base", child: "link", frame: { position: { x: 0, y: 0.2, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        motion: { type: "axes", axes: [{ id: "pitch", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] },
      }],
      sites: [{ id: "tip", surface: { type: "point" }, on: { type: "link", id: "link", frame: { position: { x: 0, y: 0, z: 1 }, rotation: TRIAL_ORIGIN.rotation } } }],
    };
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "carried-handoff", end: atMoment("t3"),
      bodies: [
        { ...placeBody("arm", armRig, { place: TRIAL_ORIGIN }), fixed: true },
        placeBody("prop", createBlockRig({ id: "prop", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 0.5, sites: [] }), {
          place: { position: { x: 0, y: 0.2, z: 1 }, rotation: TRIAL_ORIGIN.rotation },
        }),
      ],
      statements: [
        momentAt("t0", 0), momentAt("t1", 0.5), momentAt("t2", 1.0), momentAt("t3", 1.5),
        { type: "relation", id: "holds", during: spanOf(atMoment("t0"), atMoment("t1")), meet: "frames", a: onBody("arm", "tip"), b: onBody("prop") },
        {
          type: "goal", id: "raiseArm", when: { type: "moment", at: atMoment("t1") }, approach: { from: atMoment("t0") },
          aim: { type: "frame", in: TRIAL_WORLD, frame: onBody("arm", "tip"), hold: { y: { type: "held", value: 1.0 } } },
        },
        { ...goalOnPlace("propOut", atMoment("t2"), onBody("prop"), { x: 0, y: 1.0, z: 1.5 }), approach: { from: atMoment("t1") } },
        {
          type: "goal", id: "armLater", when: { type: "moment", at: atMoment("t3") }, approach: { from: atMoment("t2") },
          aim: { type: "frame", in: TRIAL_WORLD, frame: onBody("arm", "tip"), hold: { y: { type: "held", value: 0.2 } } },
        },
        { ...goalOnPlace("propFinal", atMoment("t3"), onBody("prop"), { x: 0, y: 1.2, z: 1.8 }), approach: { from: atMoment("t2") } },
      ],
    };
    const { timed, first } = prepare(staging);
    const stmt = (id: string): number => timed.staging.statements.findIndex(({ statement }) => "id" in statement && statement.id === id);
    const armPoseAt = (deg: number, propPos: { readonly x: number; readonly y: number; readonly z: number }): IAutoMovieResolvedPose => ({
      bodies: [
        { body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(deg), velocity: null, rates: null },
        { body: 1, root: { position: propPos, rotation: TRIAL_ORIGIN.rotation }, values: new Float64Array(), velocity: null, rates: null },
      ],
    });
    // At -45 deg pitch about +X, link tip (0,0,1) rotates to y = 0.2 + sin(45 deg), z = cos(45 deg), both sqrt(1/2).
    const heldPos = { x: 0, y: 0.2 + Math.sqrt(0.5), z: Math.sqrt(0.5) };
    const targets: readonly IPosedTarget[] = [
      {
        second: 0.5,
        statements: [stmt("raiseArm")],
        open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        roots: [],
        laid: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        knot: { second: 0.5, pose: armPoseAt(-45, heldPos), asked: [], parts: [] },
        near: armPoseAt(0, { x: 0, y: 0.2, z: 1 }),
        starts: () => "rest",
      },
      makeTarget(1.0, [stmt("propOut")], [1], armPoseAt(-45, { x: 0, y: 1.0, z: 1.5 })),
      {
        second: 1.5,
        statements: [stmt("armLater"), stmt("propFinal")],
        open: [
          { body: 0, root: false, coordinates: Int32Array.of(0) },
          { body: 1, root: true, coordinates: new Int32Array() },
        ],
        roots: [1],
        laid: [
          { body: 0, root: false, coordinates: Int32Array.of(0) },
          { body: 1, root: true, coordinates: new Int32Array() },
        ],
        knot: { second: 1.5, pose: armPoseAt(0, { x: 0, y: 1.2, z: 1.8 }), asked: [], parts: [] },
        near: armPoseAt(-45, { x: 0, y: 1.0, z: 1.5 }),
        starts: () => "rest",
      },
    ];
    const plans: readonly IApproachPlan[] = planApproaches(timed, 0, targets);
    const laid = valueOf(layApproaches(timed, first, targets, plans));
    // Verify prop starts at the lifted arm tip at t=0.5 (not the unlifted t=0 pose y=0.2) and arrives cleanly at t=1.0, t=1.5!
    const atRelease = valueOf(readPose({ passes: timed.passes, staging: timed.staging, pieces: laid.movement.pieces, bodies: [1], second: 0.5, side: "right" }));
    near(atRelease.bodies[0]!.root.position.y, heldPos.y, 1e-3, "prop inherits lifted holder tip y at release");
    near(atRelease.bodies[0]!.root.position.z, heldPos.z, 1e-3, "prop inherits lifted holder tip z at release");
    const atMid = valueOf(readPose({ passes: timed.passes, staging: timed.staging, pieces: laid.movement.pieces, bodies: [1], second: 1.0, side: "left" }));
    near(atMid.bodies[0]!.root.position.y, 1.0, 1e-4, "prop reaches t=1.0 target");
    const atEnd = valueOf(readPose({ passes: timed.passes, staging: timed.staging, pieces: laid.movement.pieces, bodies: [1], second: 1.5, side: "left" }));
    near(atEnd.bodies[0]!.root.position.y, 1.2, 1e-4, "prop reaches t=1.5 target");
  });
});

// A speed of four runs out by two degrees in one second. The step
// covers both those degrees and the small gap between the endpoints.
// For distinct endpoints the rate limit on the chord also applies.
test.each([
  { goal: 1 / 65536, speed: 4, begin: 0 },
  { goal: -1 / 65536, speed: -4, begin: 0 },
  { goal: 2, speed: 8, begin: 0.5 },
])("a running joint accounts for its return distance to $goal", ({ goal, speed, begin }): void => {
  const { timed, first } = prepare({
    ...TRIAL_SETTING, id: "returning", end: atMoment("end"),
    bodies: [placeBody("bar", createRowRig("row", ["hinge"]), {
      values: [{ of: "hinge", axis: "turn", value: 0, rate: -speed }],
    }, true)],
    statements: [
      momentAt("start", 0), momentAt("target", 1), momentAt("end", 2),
      goalOnValue({ id: "arrive", body: "bar", axis: "turn", of: "hinge", at: atMoment("target"), value: goal, spread: 0 }),
    ],
  });
  const statement = timed.staging.statements.findIndex(({ statement }) => statement.id === "arrive");
  const open = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
  const target = { ...makeTarget(1, [statement], [], { bodies: [{
    body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(goal), rates: Float64Array.of(speed), velocity: null,
  }] }), open, laid: open };
  const delayed = 1 - (2 * goal) / speed;
  const plans: readonly IApproachPlan[] = [{
    body: 0, freedom: 0, start: 0, until: 2, stands: false, paced: null,
    meets: [{
      target: 0, statement, isBeginStated: false, beside: [],
      time: { begin: delayed, peak: 0.5, share: null, stop: null },
      delay: { begin: 0, delayed, room: 90, near: 0.5 },
    }],
  }];
  const starts: number[] = [];
  const passes: IPasses = {
    ...timed.passes,
    layApproach(unit, request) {
      starts.push(request.targets[0]!.own[0]!.begin);
      return timed.passes.layApproach(unit, request);
    },
  };
  const result = valueOf(layApproaches({ ...timed, passes }, first, [target], plans));
  assert.deepEqual(starts, [begin]);
  assert.equal((result.plans ?? plans)[0]!.meets[0]!.time.begin, begin);
  assert.equal(plans[0]!.meets[0]!.time.begin, delayed);
  const at = (second: number) => valueOf(readPose({
    passes, staging: timed.staging, pieces: result.movement.pieces, bodies: [0], second, side: second === 0 ? "right" : "left",
  })).bodies[0]!;
  near(at(0).rates![0]!, -speed, 1e-9, "initial rate");
  const end = at(1);
  near(end.values[0]!, goal, 1e-9, "arrival angle");
  near(end.rates![0]!, speed, 1e-9, "arrival rate");
});

function makeTarget(
  second: number,
  statements: readonly number[],
  roots: readonly number[],
  pose: IAutoMovieResolvedPose,
): IPosedTarget {
  const open = roots.map((body) => ({ body, root: true, coordinates: new Int32Array() }));
  return {
    second,
    statements,
    open,
    roots,
    laid: open,
    knot: { second, pose, asked: [], parts: [] },
    near: pose,
    starts: () => "rest",
  };
}

function prepare(staging: IAutoMovieStaging): { readonly timed: ITimed; readonly first: IMovement } {
  const passes: IPasses = bindPasses();
  const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Inline rig."); } }));
  const ways = valueOf(layWays({ passes, ...declared }));
  const timed: ITimed = valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } }));
  const first: IMovement = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, 0));
  return { timed, first };
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
