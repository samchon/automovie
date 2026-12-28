import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsMeetingTime as Meeting } from "../../services/AutoMovieKinematicsMeetingTime";
import { frameMotion } from "../frame-moving/frameMotion";
import type { ITimed } from "../leg-solving/ITimed";
import { layBase } from "../root-carrying/layBase";
import { openContact } from "../schedule-setting/openContact";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { createExcavatorRig } from "../test/trial/createExcavatorRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { commonArrival } from "./commonArrival";
import { meetGap } from "./meetGap";

test.each([8, 16])("A free second checks both gaps after separate first hits across %i cuts", (count) => {
  const origin = { x: 0, y: 0, z: 0 };
  let reads = 0;
  const gap = (holds: (second: number) => boolean): Meeting.IProps => ({
    interval: { start: 0, end: 1 }, step: 1 / count, tolerance: 1e-6,
    goers: [{ leaves: 0, at: origin, start: 0, speed: 1, acceleration: null, braking: null, detour: 1, wants: null }],
    target: (second) => {
      ++reads;
      return { success: true, value: { at: { ...origin, x: holds(second) ? second : 2 }, recedes: 0 } };
    },
  });
  const angle = gap((at) => at >= 0.5 && at <= 0.75);
  const ask = (again: number) => commonArrival([
    gap((at) => at <= 0.25 || at >= again), angle,
  ], 0.5, [0.25, 0.5, 0.625, 0.75]);
  // Opaque moving gaps cannot certify absence between samples: report undecided, not missed.
  assert.deepEqual(ask(1), { success: true, value: { type: "undecided" } });
  assert.deepEqual(ask(0.75), { success: true, value: { type: "met", second: 0.75 } });
  assert.deepEqual(ask(0.625), { success: true, value: { type: "met", second: 0.625 } });
  assert.ok(reads <= 2 * count + 100, String(reads));
});

test("commonArrival distinguishes narrow moving overlap, certified standing exclusion and boundary ties", () => {
  const origin = { x: 0, y: 0, z: 0 };
  const step = 1 / 30;
  const goer = { leaves: 0, at: origin, start: 0, speed: 1, acceleration: null, braking: null, detour: 1, wants: null };
  // Narrow feasible window (0.4h, 0.6h) between adjacent probe samples on moving opaque targets:
  // without a cut, neither sample hits, so commonArrival must report undecided rather than missed.
  const narrow = (at: number): boolean => at > 0.4 * step && at < 0.6 * step;
  const moving = (holds: (at: number) => boolean): Meeting.IProps => ({
    interval: { start: 0, end: step }, step, tolerance: 1e-6, goers: [goer],
    target: (second) => ({ success: true, value: { at: { ...origin, x: holds(second) ? 0 : 2 }, recedes: 0 } }),
  });
  const withoutCut = commonArrival([moving(() => true), moving(narrow)], 0, []);
  assert.deepEqual(withoutCut, { success: true, value: { type: "undecided" } });
  const withCut = commonArrival([moving(() => true), moving(narrow)], 0, [0.5 * step]);
  assert.ok(withCut.success && withCut.value.type === "met");
  assert.ok(withCut.value.second > 0.4 * step && withCut.value.second <= 0.5 * step);

  // Certified standing separation: stationary targets with recedes === 0 certify exclusion in O(1) reads.
  for (const duration of [8, 16]) {
    let standingReads = 0;
    const steady = (x: number): Meeting.IProps => ({
      interval: { start: 0, end: duration }, standing: true, step: 1 / 30, tolerance: 1e-6, goers: [goer],
      target: () => {
        ++standingReads;
        return { success: true, value: { at: { ...origin, x }, recedes: 0 } };
      },
    });
    const missed = commonArrival([steady(duration + 1), steady(0.5)], 0.5, []);
    assert.deepEqual(missed, { success: true, value: { type: "missed" } });
    assert.ok(standingReads <= 4, `expected O(1) <= 4 standing reads for duration ${duration}, got ${standingReads}`);

    // Positive control: feasible standing targets bisect directly without stepping every 1/30 s.
    standingReads = 0;
    const hit = commonArrival([steady(duration - 0.5), steady(0.5)], 0.5, []);
    assert.ok(hit.success && hit.value.type === "met");
    assert.ok(Math.abs(hit.value.second - (duration - 0.5)) <= 1e-6);
    assert.ok(standingReads <= 60, `expected direct bisection reads <= 60, got ${standingReads}`);
  }

  // Singleton interval [end, end]: no open interior exists, so failure at end certifies missed.
  const singleton = commonArrival([moving(() => false), moving(() => true)], step, []);
  assert.deepEqual(singleton, { success: true, value: { type: "missed" } });
});

/** What the last statement asks for in the step of a body, with the movement before it. */
const ask = <Value>(
  staging: IAutoMovieStaging,
  name: string,
  work: (answer: ReturnType<typeof meetGap>, apart: (second: number) => number, timed: ITimed) => Value,
): Value =>
  withTimed(staging, (timed) => {
    const laid = layBase(timed);
    assert.ok(laid.success);
    const number: number = timed.staging.statements.length - 1;
    const step: number = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => timed.staging.bodies[body]!.id === name));
    const apart = (second: number): number => {
      const placed = frameMotion(timed, laid.value.pieces, timed.staging.statements[number]!.frames.slice(0, 2), second, "left");
      assert.ok(placed.success);
      const [a, b] = placed.value.map(({ at }) => at.position);
      return AutoMovieGeometryMath.hypot(a!.x - b!.x, a!.y - b!.y, a!.z - b!.z);
    };
    return work(meetGap(timed, laid.value, step, openContact(timed, number), []), apart, timed);
  });

/** The box comes as near to the cart as `most`, and covers 3 m in a second. */
const nears = (most: number): IAutoMovieStaging =>
  createDrive([
    {
      type: "instant", id: "met",
      bounds: [{
        after: atMoment("begin"), least: 0.01,
        prefers: { type: "reach", frame: onBody("box"), to: onBody("cart"), distance: 3, seconds: 1, power: 1 },
      }],
    },
    {
      type: "goal", id: "nears", when: { type: "moment", at: atMoment("met") }, roots: ["box"],
      aim: { type: "measure", measure: { type: "distance", from: onBody("cart"), to: onBody("box") }, within: { most } },
    },
  ]);

/** A machine that brings its hook near its own tracks. */
const folds = (most: number): IAutoMovieStaging => {
  const statements: readonly IAutoMovieStagingStatement[] = [
    momentAt("begin", 0), momentAt("end", 4),
    { type: "instant", id: "met", bounds: [{ after: atMoment("begin"), least: 0.01 }] },
    {
      type: "goal", id: "folds", when: { type: "moment", at: atMoment("met") },
      aim: { type: "measure", measure: { type: "distance", from: onBody("machine", "tracks"), to: onBody("machine", "hook") }, within: { most } },
    },
  ];
  return { ...TRIAL_SETTING, id: "own", end: atMoment("end"), bodies: [placeBody("machine", createExcavatorRig(1), {}, true)], statements };
};

describe("A free second of a contact that is no meeting of two frames of two bodies", (): void => {
  test("a distance comes when what lacks of it is covered in the wanted time", (): void => {
    ask(nears(0.5), "box", (answer, apart) => {
      assert.ok(answer.success && answer.value !== null);
      const { least } = answer.value.bound;
      near(3 * least, apart(least) - 0.5, 0.01, "the way of the box to half a metre from the cart");
      assert.ok(3 * (least - 0.05) < apart(least - 0.05) - 0.5);
    });
  });

  test("a distance that is there already takes no time", (): void => {
    ask(nears(9), "box", (answer) => near(answer.value!.bound.least, 0.01, 1e-3, "the least time that is stated"));
  });

  test("a step that moves nothing of the contact asks for nothing", (): void => {
    ask(nears(0.5), "cart", (answer) => assert.deepEqual(answer, { success: true, value: null }));
  });

  test("a target on the same body is reached by the joints between both, at their limits", (): void => {
    ask(folds(1), "machine", (answer, apart, { staging }) => {
      assert.ok(answer.success && answer.value !== null);
      const { least, limit } = answer.value.bound;
      assert.ok(apart(0) > 1 && least > 0.01 && least < 4, `${least} s`);
      assert.ok(limit?.type === "limit");
      assert.equal(limit.body, staging.bodies[0]!.id);
    });
    const [near1, near2] = [1, 3].map((most) => ask(folds(most), "machine", (answer) => answer.value!.bound.least));
    assert.ok(near2! < near1!, "the shorter way takes less time");
  });
});
