import type {
  IAutoMovieBodySet,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStatement,
  IAutoMovieRig,
  IAutoMovieRigLink,
  IAutoMovieRigSolid,
  IAutoMovieStagingBody,
  IAutoMovieStagingMeeting,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import type { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { standCurve } from "../curve-writing/standCurve";
import type { ITimed } from "../leg-solving/ITimed";
import { addressKey } from "../staging-reading/addressKey";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { IFoundTouch } from "./IFoundTouch";
import { findTouches } from "./findTouches";

describe("findTouches stick-impact guards", (): void => {
  test("a selected solid supplies both the measured bracket and the first impact on its link", (): void => {
    const rig: IAutoMovieRig = createBlockRig({ id: "carrier", half: { x: 0.125, y: 0.125, z: 0.125 }, mass: 2, sites: [] });
    const stop: IAutoMovieRig = createBlockRig({ id: "wall", half: { x: 0.125, y: 0.125, z: 0.125 }, mass: null, sites: [] });
    const root: IAutoMovieRigLink = rig.links[0]!;
    const back: IAutoMovieRigSolid = root.solids[0]!;
    assert.equal(back.kind, "box");
    const front: IAutoMovieRigSolid = { ...back, id: "front", transform: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.125, z: 0 } } };
    function observe(part: string, reverse: boolean, swap: boolean): ISelection {
      const driver: IAutoMovieRig = {
        ...rig, links: [{ ...root, solids: swap ? [front, back] : [back, front] }],
      };
      const moving: IAutoMovieBodySet = { bodies: ["driven"], only: [{ body: "driven", part }] };
      const fixed: IAutoMovieBodySet = { bodies: ["stop"] };
      const timed: ITimed = timeStaging({
        ...TRIAL_SETTING, id: "parts", end: atMoment("end"),
        bodies: [placeBody("driven", driver), placeBody("stop", stop, {}, true)],
        statements: [
          momentAt("begin", 0), momentAt("end", 1),
          { type: "meeting", id: "law", during: spanOf(atMoment("begin")), law: { type: "solid" },
            a: reverse ? fixed : moving, b: reverse ? moving : fixed },
        ],
      });
      const life: IAutoMovieMotionInterval = { start: 0, end: 1 };
      // At 0.5 m/s the front reaches the panel at 0.5 s. The back takes another 0.25 s.
      const pieces: readonly IAutoMovieResolvedPieces[] = [0, 1].map((body: number): IAutoMovieResolvedPieces => ({
        body, interval: life, holder: -1,
        place: body === 0 ? {
          kind: "place", width: 3, times: Float64Array.of(0, 1),
          coefficients: Float64Array.of(0, 0, 0, 0, -0.625, 0.5, 0, 0, 0, 0, 0, 0),
        } : standCurve("place", [0, 0, 0], life),
        attitude: standCurve("attitude", [0, 0, 0, 1], life), coordinates: [], still: new Float64Array(0),
      }));
      const { staging, schedule }: ITimed = timed;
      const prepared: ReturnType<typeof AutoMovieKinematicsClearanceMeasuring.prepare> = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }: IAutoMovieResolvedBody): IAutoMovieResolvedRig => rig) });
      assert.ok(prepared.success);
      const measured: ReturnType<typeof AutoMovieKinematicsClearanceMeasuring.measure> = AutoMovieKinematicsClearanceMeasuring.measure({
        staging, schedule, pieces, moving: [{ body: 0, interval: life }], later: [], last: null, prepared: prepared.value,
      });
      assert.ok(measured.success);
      const found: IReport = findTouches(timed, {
        pieces, begin: 0, counts: new Map(), touches: [], write: (): null => null, ends: (): Float64Array => Float64Array.of(1, 1),
        measured: measured.value,
      });
      return {
        part, reverse, swap,
        below: measured.value.filter(({ clearance: c }: IMeasured): boolean => c.answer === "below").map(({ clearance: c }: IMeasured): number => c.interval.start),
        hits: found.fresh.map(({ touch, remains }: IHit): number[] => [touch.second, remains.value]),
      };
    }
    // The solid that is asked for stands behind the other one of its link in the list.
    const all: ISelection[] = [observe(front.id, false, false), observe(back.id, true, true), observe(root.id, true, false)];
    const report: string = JSON.stringify(all);
    for (const { part, below, hits } of all) {
      const when: number = part === back.id ? 0.75 : 0.5;
      assert.equal(below.length, 1, report);
      assert.equal(hits.length, 1, report);
      assert.ok(Math.abs(hits[0]![0]! - when) <= TRIAL_SETTING.tolerance.time, report);
      assert.equal(hits[0]![1], 0.5, report);
    }
  });

  test("two stationary surfaces already touching stick once without a rebound", (): void => {
    const rig: IAutoMovieRig = createBlockRig({ id: "body", half: { x: 0.125, y: 0.125, z: 0.125 }, mass: 1, sites: [] });
    function observe(law: "stick" | "solid" | "pass", apart: boolean, reverse: boolean): IStationary {
      const timed: ITimed = timeStaging({
        ...TRIAL_SETTING, id: "still", end: atMoment("end"),
        bodies: [placeBody("a", rig), placeBody("b", rig, {}, true)],
        statements: [
          momentAt("begin", 0), momentAt("end", 1),
          { type: "meeting", id: "law", during: spanOf(atMoment("begin")), law: { type: law },
            a: { bodies: [reverse ? "b" : "a"] }, b: { bodies: [reverse ? "a" : "b"] } },
        ],
      });
      const interval: IAutoMovieMotionInterval = { start: 0, end: 1 };
      const pieces: readonly IAutoMovieResolvedPieces[] = [0, 1].map((body: number): IAutoMovieResolvedPieces => ({
        body, interval, holder: -1,
        place: standCurve("place", [0, body === 0 ? (apart ? -0.5 : -0.25) : 0, 0], interval),
        attitude: standCurve("attitude", [0, 0, 0, 1], interval), coordinates: [], still: new Float64Array(0),
      }));
      const { staging, schedule }: ITimed = timed;
      const prepared: ReturnType<typeof AutoMovieKinematicsClearanceMeasuring.prepare> = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }: IAutoMovieResolvedBody): IAutoMovieResolvedRig => rig) });
      assert.ok(prepared.success);
      const measured: ReturnType<typeof AutoMovieKinematicsClearanceMeasuring.measure> = AutoMovieKinematicsClearanceMeasuring.measure({
        staging, schedule, pieces, moving: [{ body: 0, interval }], later: [], last: null, prepared: prepared.value,
      });
      assert.ok(measured.success);
      const query: IQuery = {
        pieces, begin: 0, counts: new Map(), touches: [], write: (): null => null, ends: (): Float64Array => Float64Array.of(1, 1),
        measured: measured.value,
      };
      const first: IReport = findTouches(timed, query);
      const final = { ...query, exhausted: true };
      const ended: IReport = findTouches(timed, final);
      assert.deepEqual(ended.fresh, first.fresh);
      assert.deepEqual(ended.open, first.open);
      assert.equal(ended.next, null, "a final look reports the encounter without preparing another play");
      const again: IReport | null = first.next && findTouches(timed, { ...query, ...first.next });
      return {
        law, apart, reverse, gaps: measured.value.map(({ clearance: c }: IMeasured): (string | number | null)[] => [c.answer, c.least]),
        first: first.fresh.map(({ touch, remains }: IHit): number[] => [touch.second, remains.value]),
        repeats: again?.fresh.length ?? 0,
      };
    }
    const all: IStationary[] = [observe("stick", false, true), observe("solid", false, false), observe("pass", false, false), observe("stick", true, false)];
    const report: string = JSON.stringify(all);
    for (const { law, apart, first, repeats } of all) {
      assert.deepEqual(first, law === "stick" && !apart ? [[0, 0]] : [], report);
      assert.equal(repeats, 0, report);
    }
  });

  test("a slow approach keeps its impact while a stationary crossing and a graze give no rebound speed", (): void => {
    const rig: IAutoMovieRig = createBlockRig({ id: "body", half: { x: 0.125, y: 0.125, z: 0.125 }, mass: 1, sites: [] });
    function observe(h: number, shape: "linear" | "starts" | "grazes"): IApproach {
      const life: IAutoMovieMotionInterval = { start: 0, end: 2 * h };
      const timed: ITimed = timeStaging({
        ...TRIAL_SETTING, id: "cut", end: atMoment("end"),
        bodies: [placeBody("driver", rig), { ...placeBody("wall", rig), fixed: true }],
        statements: [
          momentAt("begin", 0), momentAt("end", life.end),
          { type: "meeting", id: "one", during: spanOf(atMoment("begin")), law: { type: "solid", rebound: 1 },
            a: { bodies: ["driver"] }, b: { bodies: ["wall"] } },
        ],
      });
      const speed: number = 0.125 / h;
      const q: number = speed / h;
      const linear: boolean = shape === "linear";
      const pieces: readonly IAutoMovieResolvedPieces[] = [0, 1].map((body: number): IAutoMovieResolvedPieces => ({
        body, interval: life, holder: -1,
        place: body === 0 ? {
          kind: "place", width: 3, times: Float64Array.of(0, h, 2 * h),
          coefficients: Float64Array.of(
            0, 0, 0, 0, -0.375, linear ? speed : 2 * speed, linear ? 0 : -q, 0, 0, 0, 0, 0,
            0, 0, 0, 0, -0.25, linear ? speed : 0, linear ? 0 : shape === "starts" ? q : -q, 0, 0, 0, 0, 0,
          ),
        } : standCurve("place", [0, 0, 0], life),
        attitude: standCurve("attitude", [0, 0, 0, 1], life), coordinates: [], still: new Float64Array(0),
      }));
      const { staging, schedule }: ITimed = timed;
      const prepared: ReturnType<typeof AutoMovieKinematicsClearanceMeasuring.prepare> = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }: IAutoMovieResolvedBody): IAutoMovieResolvedRig => rig) });
      assert.ok(prepared.success);
      const measured: ReturnType<typeof AutoMovieKinematicsClearanceMeasuring.measure> = AutoMovieKinematicsClearanceMeasuring.measure({
        staging, schedule, pieces, moving: [{ body: 0, interval: life }], later: [], last: null, prepared: prepared.value,
      });
      assert.ok(measured.success);
      const closing: number[] = [];
      const found: IReport = findTouches({ ...timed, passes: {
        ...timed.passes, placeFrames: (query: AutoMovieKinematicsFrameReading.IProps): ReturnType<typeof timed.passes.placeFrames> => {
          const result: ReturnType<typeof timed.passes.placeFrames> = timed.passes.placeFrames(query);
          if (result.success && query.frames.length === 2)
            closing.push(result.value[0]!.velocity!.linear.y - result.value[1]!.velocity!.linear.y);
          return result;
        },
      } }, {
        pieces, begin: 0, counts: new Map(), touches: [], write: (): null => null, ends: (): Float64Array => Float64Array.of(life.end, life.end),
        measured: measured.value,
      });
      return {
        shape, h, speed, closing, below: measured.value.some(({ clearance: c }: IMeasured): boolean => c.answer === "below"),
        touches: found.fresh.map(({ touch, remains }: IHit): number[] => [touch.second, remains.value]),
        open: found.open.map(({ touch }: IHit): number => touch.second),
      };
    }
    const all: IApproach[] = (["linear", "starts", "grazes"] as const).map((shape): IApproach => observe(32, shape));
    const report: string = JSON.stringify(all);
    for (const { h, speed, shape, below, touches } of all) {
      assert.equal(below, shape !== "grazes", report);
      assert.equal(touches.filter(([, closing]: number[]): boolean => closing! > 0).length, Number(shape === "linear"), report);
      if (shape === "linear") {
        assert.ok(Math.abs(touches[0]![0]! - h) <= TRIAL_SETTING.tolerance.time, report);
        assert.equal(touches[0]![1], speed, report);
      }
    }
  });

  test("a pair that jumps into an overlap touches nowhere, and that is told with both seconds", (): void => {
    const rig: IAutoMovieRig = createBlockRig({ id: "body", half: { x: 0.125, y: 0.125, z: 0.125 }, mass: 1, sites: [] });
    const life: IAutoMovieMotionInterval = { start: 0, end: 2 };
    const { staging, schedule, ...timed }: ITimed = timeStaging({
      ...TRIAL_SETTING, id: "jump", end: atMoment("end"),
      bodies: [placeBody("driver", rig), { ...placeBody("wall", rig), fixed: true }],
      statements: [
        momentAt("begin", 0), momentAt("end", life.end),
        { type: "meeting", id: "one", during: spanOf(atMoment("begin")), law: { type: "solid", rebound: 1 },
          a: { bodies: ["driver"] }, b: { bodies: ["wall"] } },
      ],
    });
    // It stands 0.25 m before the wall for a second and 0.125 m inside of it from then on.
    const pieces: readonly IAutoMovieResolvedPieces[] = [0, 1].map((body: number): IAutoMovieResolvedPieces => ({
      body, interval: life, holder: -1,
      place: body === 0 ? {
        kind: "place", width: 3, times: Float64Array.of(0, 1, 2),
        coefficients: Float64Array.of(0, 0, 0, 0, -0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -0.125, 0, 0, 0, 0, 0, 0, 0),
      } : standCurve("place", [0, 0, 0], life),
      attitude: standCurve("attitude", [0, 0, 0, 1], life), coordinates: [], still: new Float64Array(0),
    }));
    const prepared: ReturnType<typeof AutoMovieKinematicsClearanceMeasuring.prepare> = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map((one: IAutoMovieResolvedBody): IAutoMovieResolvedRig => one.rig) });
    assert.ok(prepared.success);
    const measured: ReturnType<typeof AutoMovieKinematicsClearanceMeasuring.measure> = AutoMovieKinematicsClearanceMeasuring.measure({
      staging, schedule, pieces, moving: [{ body: 0, interval: life }], later: [], last: null, prepared: prepared.value,
    });
    assert.ok(measured.success);
    const told: (readonly [kind: string, segments: readonly (string | number)[], value: unknown, second: number | undefined])[] = [];
    const found: IReport = findTouches({ ...timed, staging, schedule, passes: {
      ...timed.passes, tell: ({ kind, segments, value }, second) => void told.push([kind, segments, value, second]),
    } }, {
      pieces, begin: 0, counts: new Map(), touches: [], write: (): null => null, ends: (): Float64Array => Float64Array.of(life.end, life.end),
      measured: measured.value,
    });
    assert.deepEqual([found.next, found.fresh.length, found.open.length], [null, 0, 0]);
    assert.equal(told.length, 1, JSON.stringify(told));
    const [kind, segments, value, second] = told[0]!;
    assert.deepEqual([kind, segments], ["undecided", ["statements", 2]]);
    const [apart, overlaps] = value as readonly [number, number];
    assert.ok(apart <= 1 && overlaps >= 1 && overlaps - apart <= TRIAL_SETTING.tolerance.time, JSON.stringify(told));
    assert.equal(second, overlaps);
  });

  test("a crossing prepares its pair once and uses each measured pose once", (): void => {
    const rig: IAutoMovieRig = createBlockRig({ id: "piece", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    function observe(count: number, pairs: number, together: boolean): ICount {
      const ids: string[] = Array.from({ length: count }, (_: unknown, i: number): string => `piece${i}`);
      const timed: ITimed = timeStaging({
        ...TRIAL_SETTING, id: "lanes", end: atMoment("end"),
        bodies: ids.map((id: string, i: number): IAutoMovieStagingBody => ({ ...placeBody(id, rig), fixed: i % 2 === 1 && !together })),
        statements: [
          momentAt("begin", 0), momentAt("end", 1),
          ...Array.from({ length: pairs }, (_: unknown, i: number): IAutoMovieStagingMeeting => ({
            type: "meeting" as const, id: `lane${i}`, during: spanOf(atMoment("begin")), law: { type: "solid" as const },
            a: { bodies: [ids[2 * i]!] }, b: { bodies: [ids[2 * i + 1]!] },
          })),
        ],
      });
      const life: IAutoMovieMotionInterval = { start: 0, end: 1 };
      const pieces: readonly IAutoMovieResolvedPieces[] = ids.map((_: string, body: number): IAutoMovieResolvedPieces => {
        const y: number = body % 2 === 0 ? -0.25 : 0;
        const speed: number = body % 2 === 0 ? (together ? 0.05 : 0.1) : (together ? -0.05 : 0);
        return {
          body, interval: life, holder: -1,
          place: {
            kind: "place", width: 3, times: Float64Array.of(0, 1),
            coefficients: Float64Array.of(Math.floor(body / 2), 0, 0, 0, y, speed, 0, 0, 0, 0, 0, 0),
          },
          attitude: standCurve("attitude", [0, 0, 0, 1], life), coordinates: [], still: new Float64Array(0),
        };
      });
      // Each side is one box. Reading its convex core prepares it, both for
      // a direct question and for a snapshot of the selected pairs.
      const starts: Uint32Array = new Uint32Array(count);
      const poses: number[][] = ids.map((): number[] => []);
      const watched: typeof timed = {
        ...timed,
        passes: {
          ...timed.passes,
          prepareClearance: (unit: string, request: IRigs): ReturnType<typeof timed.passes.prepareClearance> => {
            const found: ReturnType<typeof timed.passes.prepareClearance> = timed.passes.prepareClearance(unit, request);
            const { bodies }: AutoMovieKinematicsClearanceMeasuring.IPrepared = found.value;
            const cores: ICores = bodies.cores.map((row: ICores[number], link: number): ICore[] => {
              const copy: ICore[] = [...row];
              Object.defineProperty(copy, 0, {
                enumerable: true,
                get(): ICore | undefined {
                  starts[link] = starts[link]! + 1;
                  return row[0];
                },
              });
              return copy;
            });
            return { ...found, value: { ...found.value, bodies: { ...bodies, cores } } };
          },
          sweepTree: (request: AutoMovieKinematicsTreeSweep.IProps): ReturnType<typeof timed.passes.sweepTree> => {
            const result: ReturnType<typeof timed.passes.sweepTree> = timed.passes.sweepTree(request);
            if (result.success && request.want.links && !request.want.velocities)
              poses[request.pose.body]!.push(result.value.frames[1]!);
            return result;
          },
        },
      };
      const { fresh }: IReport = findTouches(watched, {
        pieces, begin: 0, counts: new Map(), touches: [], write: (): null => null, ends: (): Float64Array => new Float64Array(count).fill(1),
        measured: Array.from({ length: pairs }, (_: unknown, i: number): IMeasured => ({
          away: false, yields: null, clearance: {
            statement: timed.staging.statements.findIndex(({ statement }: IAutoMovieResolvedStatement): boolean => statement.id === `lane${i}`),
            a: { body: 2 * i, link: 0 }, b: { body: 2 * i + 1, link: 0 },
            gap: -0.0025, answer: "below", interval: { start: 0.75, end: 1 },
            missing: null, least: -0.05, worst: 1,
          },
        })),
      });
      const keys: string[] = poses.flatMap((values: number[], body: number): string[] => body % 2 === 0
        ? values.map((y: number, i: number): string => `${body}/${body + 1}/${y}/${poses[body + 1]![i]}`)
        : []);
      return {
        count, pairs, together, starts: [...starts], asks: poses.map(({ length }: number[]): number => length),
        reads: keys.length, distinct: new Set(keys).size,
        hits: fresh.map(({ touch, remains }: IHit): number[] => [touch.a.body, touch.b.body, touch.second, remains.value]),
      };
    }
    // Two pairs, and two bodies beside them that no law names.
    const all: ICount[] = [observe(6, 2, true)];
    const report: string = JSON.stringify(all);
    for (const one of all) {
      assert.equal(one.hits.length, one.pairs, report);
      for (const [i, hit] of one.hits.entries()) {
        assert.deepEqual(hit.slice(0, 2), [2 * i, 2 * i + 1], report);
        assert.ok(Math.abs(hit[2]! - 0.5) <= TRIAL_SETTING.tolerance.time, report);
        assert.ok(Math.abs(hit[3]! - 0.1) <= Number.EPSILON, report);
      }
      assert.equal(one.starts.reduce((sum: number, value: number): number => sum + value, 0), 2 * one.pairs, report);
      assert.equal(one.reads, one.asks.reduce((sum: number, value: number): number => sum + value, 0) / 2, report);
      for (const [body, n] of one.starts.entries()) {
        assert.equal(n, Number(body < 2 * one.pairs), report);
        assert.equal(one.asks[body]! > 0, n > 0, report);
        if (body % 2 === 1) assert.equal(one.asks[body], one.asks[body - 1], report);
      }
      assert.equal(one.reads, one.distinct, report);
    }
  });

  test("the same crossing at two clock scales finds one contact in either order of the law", (): void => {
    const rig: IAutoMovieRig = createBlockRig({ id: "unit", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    function run(
      seconds: number,
      reverse: boolean,
      law: "solid" | "stick",
      cut?: number,
      distance = TRIAL_SETTING.tolerance.distance,
      waits = false,
    ): ITime[] {
      const life: IAutoMovieMotionInterval = { start: 0, end: seconds };
      const timed: ITimed = timeStaging({
        ...TRIAL_SETTING, id: "cross", end: atMoment("end"),
        tolerance: { ...TRIAL_SETTING.tolerance, distance, time: TRIAL_SETTING.tolerance.time * seconds },
        bodies: [placeBody("lower", rig), placeBody("upper", rig)],
        statements: [
          momentAt("begin", 0), momentAt("end", seconds),
          ...(cut === undefined ? [] : [momentAt("cut", cut)]),
          { type: "meeting", id: "one", during: spanOf(atMoment("begin")), law: { type: law },
            a: { bodies: [reverse ? "upper" : "lower"] }, b: { bodies: [reverse ? "lower" : "upper"] } },
        ],
      });
      const pieces: readonly IAutoMovieResolvedPieces[] = [0, 1].map((body: number): IAutoMovieResolvedPieces => ({
        body, interval: life, holder: -1,
        place: body === 0 && waits ? {
          kind: "place", width: 3, times: Float64Array.of(0, cut!, seconds),
          coefficients: Float64Array.of(
            0, 0, 0, 0, -0.2000117, 0, 0, 0, 0, 0, 0, 0,
            0, 0, 0, 0, -0.2000117, 0.1, 0, 0, 0, 0, 0, 0,
          ),
        } : body === 0 ? {
          kind: "place", width: 3, times: Float64Array.of(0, seconds),
          coefficients: Float64Array.of(0, 0, 0, 0, -0.25, 0.1 / seconds, 0, 0, 0, 0, 0, 0),
        } : standCurve("place", [0, 0, 0], life),
        attitude: standCurve("attitude", [0, 0, 0, 1], life), coordinates: [], still: new Float64Array(0),
      }));
      const { fresh }: IReport = findTouches(timed, {
        pieces, begin: 0, counts: new Map(), touches: [], write: (): null => null, ends: (): Float64Array => Float64Array.of(seconds, seconds),
        measured: [{
          away: false, yields: null, clearance: {
            statement: timed.staging.statements.findIndex(({ statement }: IAutoMovieResolvedStatement): boolean => statement.type === "meeting"),
            a: { body: 0, link: 0 }, b: { body: 1, link: 0 },
            gap: -0.0025, answer: "below", interval: { start: 0.75 * seconds, end: seconds },
            missing: null, least: -0.05, worst: seconds,
          },
        }],
      });
      return fresh.map(({ touch, remains }: IHit): ITime => ({
        first: touch.a.body, at: touch.second / seconds, speed: remains.value * seconds,
      }));
    }
    const observations: ITrial[] = ([[1, false, "solid"], [100, true, "stick"]] as const).map(([seconds, reverse, type]): ITrial =>
      ({ seconds, reverse, type, found: run(seconds, reverse, type) }));
    for (const { reverse, found } of observations) {
      assert.equal(found.length, 1, JSON.stringify(observations));
      const [one]: readonly ITime[] = found;
      assert.equal(one!.first, Number(reverse));
      assert.ok(Math.abs(one!.at - 0.5) <= TRIAL_SETTING.tolerance.time, JSON.stringify(observations));
      assert.ok(Math.abs(one!.speed - 0.1) <= Number.EPSILON, JSON.stringify(observations));
    }
    const crossing: number = observations[0]!.found[0]!.at;
    // A rest ends 11.7 micrometres short of the face. Its left speed is zero,
    // but the impact comes from the following piece at 0.1 m/s.
    assert.deepEqual(run(1, false, "solid", 0.499883, undefined, true), [
      { first: 0, at: 0.499883, speed: 0.1 },
    ]);
    for (const sign of [-1, 1]) {
      const cut: number = crossing + sign * 117e-6;
      assert.equal(run(1, false, "solid", cut)[0]!.at, cut);
      assert.equal(run(1, false, "solid", crossing + sign * 0.002)[0]!.at, crossing);
      // At 0.1 m/s the same clock difference exceeds a 5 micrometre gap.
      const precise: number = run(1, false, "solid", undefined, 5e-6)[0]!.at;
      assert.equal(run(1, false, "solid", precise + sign * 117e-6, 5e-6)[0]!.at, precise);
    }
  });

  test("a closing bracket repeats only after a new separation, even one smaller than its residual", (): void => {
    const rig: IAutoMovieRig = createBlockRig({ id: "unit", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const seconds: number = 1;
    for (const reverse of [false, true]) {
      const time: number = TRIAL_SETTING.tolerance.time * seconds;
      const timed: ITimed = timeStaging({
        ...TRIAL_SETTING, id: "cross", end: atMoment("end"),
        tolerance: { ...TRIAL_SETTING.tolerance, time },
        bodies: [placeBody("lower", rig), placeBody("upper", rig)],
        statements: [
          momentAt("begin", 0), momentAt("end", seconds),
          { type: "meeting", id: "one", during: spanOf(atMoment("begin")), law: { type: "solid" },
            a: { bodies: [reverse ? "upper" : "lower"] }, b: { bodies: [reverse ? "lower" : "upper"] } },
        ],
      });
      const interval: IAutoMovieMotionInterval = { start: 0, end: seconds };
      const hit: number = 0.495 * seconds;
      const speed: number = 0.1 / seconds;
      const start: number = -0.2 - speed * hit;
      const base: readonly IAutoMovieResolvedPieces[] = [0, 1].map((body: number): IAutoMovieResolvedPieces => ({
        body, interval, holder: -1,
        place: body === 0 ? {
          kind: "place", width: 3, times: Float64Array.of(0, seconds),
          coefficients: Float64Array.of(0, 0, 0, 0, start, speed, 0, 0, 0, 0, 0, 0),
        } : standCurve("place", [0, 0, 0], interval),
        attitude: standCurve("attitude", [0, 0, 0, 1], interval), coordinates: [], still: new Float64Array(0),
      }));
      const measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[] = [{
        away: false, yields: null, clearance: {
          statement: timed.staging.statements.findIndex((one: IAutoMovieResolvedStatement): boolean => one.statement.type === "meeting"),
          a: { body: 0, link: 0 }, b: { body: 1, link: 0 }, gap: -0.0025, answer: "below",
          interval: { start: 0.75 * seconds, end: seconds }, missing: null, least: speed * (hit - seconds), worst: seconds,
        },
      }];
      function replay(
        pieces: readonly IAutoMovieResolvedPieces[],
        touches: readonly IFoundTouch[],
        counts: ReadonlyMap<string, number>,
      ): ReturnType<typeof findTouches> {
        return findTouches(timed, {
          pieces, measured, touches, counts, begin: 0,
          write: (): null => null, ends: (): Float64Array => Float64Array.of(seconds, seconds),
        });
      }
      const first: ReturnType<typeof findTouches> = replay(base, [], new Map());
      assert.ok(first.next);
      assert.equal(first.fresh.length, 1);
      assert.equal(replay(base, first.next.touches, first.next.counts).next, null);

      // Replay a contact accepted one quarter of the time tolerance before the zero.
      const prior: number = hit - time / 4;
      const previous: IFoundTouch = { ...first.next.touches[0]!, second: prior, through: hit + time / 4 };
      const residual: number = speed * (hit - prior);
      // Relative gap r(1 - 4u)^2(1 - 1.25u) vanishes at 1/4,
      // opens to less than r and crosses at 4/5. Adding the same speed
      // makes both individual ways monotone without changing that gap.
      const span = 0.24;
      const end = prior + span;
      for (const common of [0, 0.5, -0.5]) {
        const lower: IAutoMovieResolvedPieces = {
          ...base[0]!, place: {
            kind: "place" as const, width: 3, times: Float64Array.of(0, prior, end, seconds),
            coefficients: Float64Array.of(
              0, 0, 0, 0, start, speed + common, 0, 0, 0, 0, 0, 0,
              0, 0, 0, 0, common * prior - 0.2 - residual, common + 9.25 * residual / span,
              -26 * residual / (span * span), 20 * residual / (span * span * span), 0, 0, 0, 0,
              0, 0, 0, 0, common * end - 0.2 + 2.25 * residual, common + 0.25, 0, 0, 0, 0, 0, 0,
            ),
          },
        };
        const upper: IAutoMovieResolvedPieces = {
          ...base[1]!, place: {
            kind: "place" as const, width: 3, times: Float64Array.of(0, seconds),
            coefficients: Float64Array.of(0, 0, 0, 0, 0, common, 0, 0, 0, 0, 0, 0),
          },
        };
        const crossing = replay([lower, upper], [previous], first.next.counts);
        assert.deepEqual(crossing.open, []);
        assert.equal(crossing.fresh.length, 1);
        const { touch, remains } = crossing.fresh[0]!;
        assert.ok(Math.abs(touch.second - prior - 0.8 * span) <= time);
        const u = (touch.second - prior) / span;
        const closing = residual * (9.25 - 52 * u + 60 * u * u) / span;
        assert.ok(Math.abs(remains.value - closing) < 1e-12);
        assert.ok(crossing.next);
        assert.equal(crossing.next.touches.length, 2);
        assert.equal(replay([lower, upper], crossing.next.touches, crossing.next.counts).next, null);
      }
      const middle: number = prior + (hit - prior) / 2;
      for (const separation of [0, residual / 2, 0.001]) {
        const turns: boolean = separation === residual / 2;
        function trajectory(arrival: number): readonly IAutoMovieResolvedPieces[] {
          const peak: number = prior + (arrival - prior) / 2;
          const times: number[] = [0, prior, ...(turns ? [(prior + peak) / 2] : []), peak, arrival, seconds];
          const gaps: number[] = [speed * hit, residual, ...(turns ? [0] : []), separation || residual / 2, 0, speed * (hit - seconds)];
          const coefficients: number[] = [];
          for (let i: number = 1; i < times.length; ++i) {
            const rate: number = (gaps[i - 1]! - gaps[i]!) / (times[i]! - times[i - 1]!);
            coefficients.push(0, 0, 0, 0, -0.2 - gaps[i - 1]!, rate, 0, 0, 0, 0, 0, 0);
          }
          return [{
            ...base[0]!, place: {
              kind: "place", width: 3, times: Float64Array.from(times), coefficients: Float64Array.from(coefficients),
            },
          }, base[1]!];
        }
        const pieces: readonly IAutoMovieResolvedPieces[] = trajectory(hit);
        const again: IReport = replay(pieces, [previous], first.next.counts);
        assert.equal(again.fresh.length, Number(separation > 0));

        // The same response can delay the zero past the end of the old bracket.
        const delayed: readonly IAutoMovieResolvedPieces[] = trajectory(prior + time);
        const late: IReport = replay(delayed, [previous], first.next.counts);
        assert.equal(late.fresh.length, Number(separation > 0));
        if (separation === 0) continue;
        assert.ok(late.fresh[0]!.touch.second > previous.through!);
        assert.ok(late.fresh[0]!.remains.value > 0);
        assert.ok(late.next);
        assert.equal(replay(delayed, late.next.touches, late.next.counts).next, null);
        const { touch, remains }: (typeof again.fresh)[number] = again.fresh[0]!;
        assert.ok(middle < touch.second && touch.second <= hit);
        assert.ok(remains.value > 0);
        assert.ok(again.next);
        assert.equal(replay(pieces, again.next.touches, again.next.counts).next, null);
      }
    }
  });

  test("never calls write() when no stick or breaking meeting exists, and ignores multi-link stick impacts when all gaps are unavailable", (): void => {
    const singleRig = createBlockRig({ id: "b", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const timedPass = timeStaging({
      ...TRIAL_SETTING,
      id: "pass-only",
      end: atMoment("end"),
      bodies: [placeBody("a", singleRig), placeBody("b", singleRig)],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        { type: "meeting", id: "m", during: spanOf(atMoment("begin")), a: { bodies: ["a"] }, b: { bodies: ["b"] }, law: { type: "pass" } },
      ],
    });
    const life = { start: 0, end: 1 };
    const pieces: readonly IAutoMovieResolvedPieces[] = [0, 1].map((body) => ({
      body,
      interval: life,
      holder: -1,
      place: standCurve("place", [body, 0, 0], life),
      attitude: standCurve("attitude", [0, 0, 0, 1], life),
      coordinates: [],
      still: new Float64Array(0),
    }));
    let passWrites: number = 0;
    const passRes = findTouches(timedPass, {
      pieces,
      measured: [],
      touches: [],
      counts: new Map(),
      begin: 0,
      ends: () => Float64Array.of(1, 1),
      write: () => {
        ++passWrites;
        return null;
      },
    });
    assert.equal(passWrites, 0);
    assert.equal(passRes.next, null);

    // Multi-link bodies with NO solids -> read(a, b, ...) returns null (unavailable gap for all link pairs).
    // nearestStuckLinks must NOT accept an Infinity gap!
    const twoLinkNoSolids: IAutoMovieRig = {
      type: "rig",
      id: "two",
      materials: [],
      sites: [],
      links: [
        { id: "l0", mass: null, solids: [] },
        { id: "l1", mass: null, solids: [] },
      ],
      joints: [
        {
          id: "j0",
          parent: "l0",
          child: "l1",
          frame: TRIAL_ORIGIN,
          motion: { type: "axes", axes: [] },
        },
      ],
    };
    const timedStick = timeStaging({
      ...TRIAL_SETTING,
      id: "stick-no-solids",
      end: atMoment("end"),
      bodies: [placeBody("a", twoLinkNoSolids), placeBody("b", twoLinkNoSolids)],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        { type: "meeting", id: "meets", during: spanOf(atMoment("begin")), a: { bodies: ["a"] }, b: { bodies: ["b"] }, law: { type: "stick" } },
      ],
    });
    const fakeMotion: IAutoMovieStagedMotion = {
      type: "staged-motion",
      staging: "stick-no-solids",
      digest: "d",
      interval: life,
      curves: [],
      bodies: [],
      orders: [],
      relations: [],
      instants: [],
      events: [
        {
          second: 0.4,
          statement: { path: ["meets"], passes: [] },
          kind: "impact",
          bodies: Int32Array.of(0, 1),
          relation: -1,
          normal: { x: 1, y: 0, z: 0 },
          point: { x: 0, y: 0, z: 0 },
          impulse: { x: 1, y: 0, z: 0 },
          speed: 2,
        },
      ],
    };
    let stickWrites: number = 0;
    const stickRes = findTouches(
      {
        ...timedStick,
        requests: [
          {
            members: [],
            leaders: new Int32Array(0),
            readers: new Int32Array(0),
            from: 0,
            to: 1,
          },
        ],
      },
      {
        pieces,
        measured: [],
        touches: [],
        counts: new Map(),
        begin: 0,
        ends: () => Float64Array.of(1, 1),
        write: () => {
          ++stickWrites;
          return fakeMotion;
        },
      },
    );
    assert.equal(stickWrites, 1, "write() must be called at most once");
    assert.equal(stickRes.next, null, "unavailable gaps on all link pairs must not accept an Infinity gap");
  });
});

describe("findTouches positive stick impacts", (): void => {
  const rig: IAutoMovieRig = createBlockRig({ id: "b", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const life: IAutoMovieMotionInterval = { start: 0, end: 1 };
  const pieces: readonly IAutoMovieResolvedPieces[] = [
    {
      body: 0, interval: life, holder: -1,
      place: standCurve("place", [0, 0, 0], life),
      attitude: standCurve("attitude", [0, 0, 0, 1], life), coordinates: [], still: new Float64Array(0),
    },
    {
      body: 1, interval: life, holder: -1,
      place: {
        kind: "place", width: 3, times: Float64Array.of(0, 1),
        coefficients: Float64Array.of(1.2, -2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
      },
      attitude: standCurve("attitude", [0, 0, 0, 1], life), coordinates: [], still: new Float64Array(0),
    },
  ];
  const observe = (options: {
    readonly law?: "stick" | "solid" | "pass" | null;
    readonly second?: number;
    readonly bodies?: readonly number[];
    readonly point?: { readonly x: number; readonly y: number; readonly z: number } | null;
    readonly normal?: { readonly x: number; readonly y: number; readonly z: number } | null;
    readonly requests?: boolean;
    readonly touches?: readonly IFoundTouch[];
  } = {}) => {
    const {
      law = "stick", second = 0.5, bodies = [0, 1],
      point = { x: 0.1, y: 0, z: 0 }, normal = { x: 1, y: 0, z: 0 },
      requests = true, touches = [],
    } = options;
    const timed: ITimed = timeStaging({
      ...TRIAL_SETTING, id: "stick-hit", end: atMoment("end"),
      bodies: [placeBody("a", rig, {}, true), placeBody("b", rig, { place: { position: { x: 0.2, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } })],
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        ...(law === null ? [] : [{
          type: "meeting" as const, id: "meets", during: spanOf(atMoment("begin")),
          a: { bodies: ["a"] }, b: { bodies: ["b"] }, law: { type: law },
        }]),
      ],
    });
    const motion: IAutoMovieStagedMotion = {
      type: "staged-motion", staging: "stick-hit", digest: "d", interval: life,
      curves: [], bodies: [], orders: [], relations: [], instants: [],
      events: [{
        second, statement: { path: ["meets"], passes: [] }, kind: "impact",
        bodies: Int32Array.from(bodies), relation: -1, normal, point,
        impulse: { x: 1, y: 0, z: 0 }, speed: 5,
      }],
    };
    let writes: number = 0;
    const result = findTouches(
      requests ? { ...timed, requests: [{ members: [], leaders: new Int32Array(0), readers: new Int32Array(0), from: 0, to: 1 }] } : timed,
      {
        pieces, measured: [], touches, counts: new Map(), begin: 0,
        ends: () => Float64Array.of(1, 1),
        write: () => {
          ++writes;
          return motion;
        },
      },
    );
    return { writes, result };
  };

  test("a single-link stick impact makes one touch from the point velocity and carries it on", (): void => {
    const { writes, result } = observe();
    assert.equal(writes, 1);
    assert.equal(result.fresh.length, 1);
    const fresh = result.fresh[0]!;
    assert.equal(fresh.touch.meeting, addressKey({ path: ["meets"], passes: [] }));
    assert.equal(fresh.touch.second, 0.5);
    assert.equal(fresh.remains.unit, "m/s");
    assert.equal(fresh.remains.value, 2);
    assert.notEqual(fresh.remains.value, 5, "the event speed is not the point velocity");
    assert.equal(result.open.length, 0);
    assert.ok(result.next !== null);
    assert.equal(result.next.touches.length, 1);
    assert.equal(result.next.touches[0]!.meeting, fresh.touch.meeting);
    assert.equal(result.next.touches[0]!.second, fresh.touch.second);
    assert.deepEqual(result.next.touches[0]!.a.body, fresh.touch.a.body);
    assert.deepEqual(result.next.touches[0]!.b.body, fresh.touch.b.body);
  });

  test("negative controls reject ineligible stick impacts", (): void => {
    const touch: IFoundTouch = {
      meeting: addressKey({ path: ["meets"], passes: [] }), moment: null, second: 0.4, until: null,
      a: { type: "fixed", body: 0, link: 0, site: -1, transform: TRIAL_ORIGIN },
      b: { type: "fixed", body: 1, link: 0, site: -1, transform: TRIAL_ORIGIN },
    };
    const cases: readonly [string, Parameters<typeof observe>[0], number][] = [
      ["impact at the leg begin", { second: 0 }, 1],
      ["non-stick law", { law: "solid" }, 0],
      ["no stick law", { law: null }, 0],
      ["three bodies", { bodies: [0, 1, 0] }, 1],
      ["null point", { point: null }, 1],
      ["null normal", { normal: null }, 1],
      ["already touching pair", { touches: [touch] }, 1],
      ["no requests", { requests: false }, 0],
    ];
    for (const [name, options, writes] of cases) {
      const seen = observe(options);
      assert.equal(seen.writes, writes, `${name}: writes`);
      assert.equal(seen.result.fresh.length, 0, `${name}: fresh`);
      assert.equal(seen.result.next, null, `${name}: next`);
    }
  });
});

type IReport = ReturnType<typeof findTouches>;
type IHit = IReport["fresh"][number];
type IMeasured = AutoMovieKinematicsClearanceMeasuring.IMeasured;
type ICores = AutoMoviePhysicsClearancePreparing.IPrepared["cores"];
type ICore = ICores[number][number];

interface ISelection {
  readonly part: string;
  readonly reverse: boolean;
  readonly swap: boolean;
  readonly below: readonly number[];
  readonly hits: readonly number[][];
}

interface IStationary {
  readonly law: "stick" | "solid" | "pass";
  readonly apart: boolean;
  readonly reverse: boolean;
  readonly gaps: readonly (string | number | null)[][];
  readonly first: readonly number[][];
  readonly repeats: number;
}

interface IApproach {
  readonly shape: "linear" | "starts" | "grazes";
  readonly h: number;
  readonly speed: number;
  readonly closing: readonly number[];
  readonly below: boolean;
  readonly touches: readonly number[][];
  readonly open: readonly number[];
}

interface ICount {
  readonly count: number;
  readonly pairs: number;
  readonly together: boolean;
  readonly starts: readonly number[];
  readonly asks: readonly number[];
  readonly reads: number;
  readonly distinct: number;
  readonly hits: readonly number[][];
}

interface ITime {
  readonly first: number;
  readonly at: number;
  readonly speed: number;
}

interface ITrial {
  readonly seconds: number;
  readonly reverse: boolean;
  readonly type: "solid" | "stick";
  readonly found: readonly ITime[];
}

interface IQuery {
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly measured: readonly IMeasured[];
  readonly begin: number;
  readonly counts: ReadonlyMap<string, number>;
  readonly touches: readonly IFoundTouch[];
  readonly write: () => null;
  readonly ends: () => Float64Array;
}

interface IRigs {
  readonly rigs: readonly IAutoMovieResolvedRig[];
}
