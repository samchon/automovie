import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { drawCurve } from "../test/drawCurve";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { watchHost } from "../test/watchHost";
import { knotCurve } from "./knotCurve";
import { movementParts } from "./movementParts";
import { pacedWay } from "./pacedWay";
import { prepareCheck } from "./prepareCheck";
import { prepareJoints } from "./prepareJoints";
import { prepareWantedPlaces } from "./prepareWantedPlaces";
import { prepareWayCurves } from "./prepareWayCurves";
import { rootWithin } from "./rootWithin";
import { statementRequirements } from "./statementRequirements";
import { tableLine } from "./tableLine";
import { weighRows } from "./weighRows";

describe("Least-work checking indexing, binary search and sharing guards", (): void => {
  test("W6: movementParts ignores piece borders of unrelated bodies", (): void => {
    const { staging, seconds } = stateBodies({
      bodies: Array.from({ length: 17 }, (_, i) => ({
        rig: drawChain(`b-${i}`, [{ length: 0.2 }]),
      })),
      statements: [{
        type: "goal",
        id: "hold-b0",
        when: spanOf(atMoment("start"), atMoment("last")),
        aim: {
          type: "frame",
          in: { type: "world" },
          frame: onBody("b-0"),
          hold: { x: { type: "bounded", least: 0, most: 1 } },
        },
      }],
      instants: { start: 0, last: 10 },
    });
    const pieces: IAutoMovieResolvedPieces[] = [
      {
        body: 0,
        interval: { start: 0, end: 10 },
        holder: -1,
        place: lineCurve("place", 0, 10, [0, 0, 0], [1, 0, 0]),
        attitude: standCurve("attitude", [0, 0, 0, 1], { start: 0, end: 10 }),
        coordinates: [null],
        still: new Float64Array(1),
      },
    ];
    // Add 64 piece borders on unrelated bodies 1..16.
    for (let b: number = 1; b <= 16; ++b) {
      for (let k: number = 0; k < 4; ++k) {
        const s: number = (b * 0.13 + k * 2.1) % 9.5;
        const e: number = Math.min(10, s + 0.4);
        pieces.push({
          body: b,
          interval: { start: s, end: e },
          holder: -1,
          place: lineCurve("place", s, e, [0, 0, 0], [0.1, 0, 0]),
          attitude: standCurve("attitude", [0, 0, 0, 1], { start: s, end: e }),
          coordinates: [null],
          still: new Float64Array(1),
        });
      }
    }
    const one = staging.statements.find(({ statement }) => statement.type === "goal")!;
    const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
    const parts = movementParts(
      {
        staging,
        schedule: { seconds, phases: [], missed: [] },
        reads,
        pieces,
        masses: [],
        clearances: [],
        wanted: [],
        interval: { start: 0, end: 10 },
        last: null,
      },
      one,
      one.frames,
      [],
      [],
      { start: 0, end: 10 },
    );
    assert.equal(parts.length, 1, `expected 1 part for single smooth body-0 piece, got ${parts.length}`);
  });

  test.each([1, 16, 32])("W18: prepareCheck builds rate allowance and rate cuts once across %i bodies", (bodyCount): void => {
    const { staging, seconds } = stateBodies({
      bodies: Array.from({ length: bodyCount }, (_, i) => ({
        rig: drawChain(`r-${i}`, [{ length: 0.2, freedom: { speed: 30, acceleration: 90 } }]),
      })),
      statements: [],
      instants: { start: 0, last: 10 },
    });
    const rawPhases: readonly IAutoMovieResolvedPhase[] = Array.from({ length: 12 }, (_, i) => ({
      interval: { start: i * 0.8, end: (i + 1) * 0.8 },
      from: 0,
      to: 1,
      relations: new Int32Array(0),
    }));
    let phaseReads: number = 0;
    const phases = new Proxy(rawPhases, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++phaseReads;
        return Reflect.get(target, key, receiver);
      },
    });
    const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
    const prepared = prepareCheck({
      staging,
      schedule: { seconds, phases, missed: [] },
      reads,
    });
    assert.equal(prepared.rigs.length, bodyCount);
    for (const [index, rig] of prepared.rigs.entries())
      assert.deepEqual(rig.flatMap(({ requirement: { of } }) =>
        of.type === "limit" && (of.field === "speed" || of.field === "acceleration")
          ? [[of.body, of.field, of.limit.value]] : []),
      [[`r-${index}`, "speed", 30], [`r-${index}`, "acceleration", 90]]);
    assert.ok(phaseReads >= rawPhases.length);
    // Shared once: <= 48 phase reads; rebuilt per body: 16 * 24 = 384+ reads.
    assert.ok(phaseReads <= 60, `expected <= 60 phase reads across ${bodyCount} bodies, got ${phaseReads}`);

    // A phase lasts 0.8 seconds. One millisecond permits 0.0375 degrees/s
    // above the limit even when each cubic covers only half the phase.
    const interval = { start: 0, end: 1.6 };
    for (const body of new Set([0, bodyCount - 1])) {
      const speed = prepared.rigs[body]!.find(({ requirement: { of } }) =>
        of.type === "limit" && of.field === "speed")!.requirement;
      for (const rate of [30.03, 30.05]) {
        const pieces: IAutoMovieResolvedPieces[] = [{
          body, holder: -1, interval, place: null, attitude: null, still: Float64Array.of(0),
          coordinates: [{
            kind: "scalar", width: 1, times: Float64Array.of(0, 0.4, 0.8, 1.2, 1.6),
            coefficients: Float64Array.from([0, 0.4, 0.8, 1.2].flatMap((at) => [rate * at, rate, 0, 0])),
          }],
        }];
        const result = speed.test({
          props: { staging, schedule: prepared.schedule, reads, interval, pieces, masses: [], clearances: [], wanted: [], last: null },
          pieces: () => pieces, joints: prepareJoints(() => pieces, body),
        }, interval, () => null);
        assert.equal(result.missing, null);
        assert.deepEqual(result.faults.map((fault) => fault.interval),
          rate === 30.03 ? [] : [{ start: 0, end: 0.8 }, { start: 0.8, end: 1.6 }]);
      }
    }
  });

  test.each([16, 32])("W7: prepareWayCurves indexes pieces by body once across intervals on %i bodies", (bodyCount): void => {
    const { staging } = stateBodies({
      bodies: Array.from({ length: bodyCount }, (_, i) => ({
        rig: drawChain(`w-${i}`, [{ length: 0.2 }, { length: 0.2 }]),
      })),
      statements: [],
      instants: { start: 0, last: 10 },
    });
    const rawPieces: IAutoMovieResolvedPieces[] = Array.from({ length: bodyCount * 2 }, (_, i) => ({
      body: i % bodyCount,
      interval: i < bodyCount ? { start: 0, end: 5 } : { start: 5, end: 10 },
      holder: -1,
      place: lineCurve("place", i < bodyCount ? 0 : 5, i < bodyCount ? 5 : 10, [0, 0, 0], [0.2, 0, 0]),
      attitude: standCurve("attitude", [0, 0, 0, 1], i < bodyCount ? { start: 0, end: 5 } : { start: 5, end: 10 }),
      coordinates: [null, null],
      still: new Float64Array(2),
    }));
    let pieceReads: number = 0;
    const pieces = new Proxy(rawPieces, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++pieceReads;
        return Reflect.get(target, key, receiver);
      },
    });
    const curvesOver = prepareWayCurves(staging, pieces, [{
      type: "fixed",
      body: bodyCount - 1,
      link: 2,
      site: -1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }]);
    for (let k: number = 0; k < 10; ++k) {
      const start: number = k;
      const curves = curvesOver([], { start, end: start + 0.5 });
      assert.ok(Array.isArray(curves));
      const own = rawPieces[(k < 5 ? 1 : 2) * bodyCount - 1]!;
      assert.equal(curves.length, 3);
      assert.equal(curves[0], own.place);
      assert.equal(curves[1], own.attitude);
      assert.equal(curves[2], null);
    }
    // Indexing once reads 32 pieces; rescanning per node per interval reads > 600.
    assert.ok(pieceReads <= 96, `expected <= 96 piece reads across 10 intervals, got ${pieceReads}`);
  });

  test("W8: linear and angular velocity goals on one statement share one six-row sight", (): void => {
    const { staging, seconds } = stateBodies({
      bodies: [{ rig: drawChain("mover", [{ length: 0.2 }]) }],
      statements: [{
        type: "goal",
        id: "move-vel",
        when: spanOf(atMoment("start"), atMoment("last")),
        aim: {
          type: "frame",
          in: { type: "world" },
          frame: onBody("mover"),
          hold: { x: { type: "bounded", least: -2, most: 2 } },
          velocity: { linear: { x: 0.5, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
          speedTolerance: 0.1,
          turnTolerance: 5,
        },
      }],
      instants: { start: 0, last: 2 },
    });
    const goalIndex: number = staging.statements.findIndex(({ statement }) => statement.type === "goal");
    let rootReads: number = 0;
    const rawPlace = lineCurve("place", 0, 2, [0, 0, 0], [1, 0, 0]);
    const place: IAutoMovieStagedCurve = {
      ...rawPlace,
      coefficients: new Proxy(rawPlace.coefficients, {
        get(target, key) {
          if (typeof key === "string" && /^[0-9]+$/.test(key)) ++rootReads;
          const value = Reflect.get(target, key, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      }),
    };
    const pieces: readonly IAutoMovieResolvedPieces[] = [{
      body: 0,
      interval: { start: 0, end: 2 },
      holder: -1,
      place,
      attitude: standCurve("attitude", [0, 0, 0, 1], { start: 0, end: 2 }),
      coordinates: [null],
      still: new Float64Array(1),
    }];
    const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
    const props = {
      staging,
      schedule: { seconds, phases: [], missed: [] },
      reads,
      pieces,
      masses: [],
      clearances: [],
      wanted: [],
      interval: { start: 0, end: 2 },
      last: null,
    };
    const prepared = prepareCheck(props);
    const reqs = statementRequirements(
      props,
      goalIndex,
      prepared.statements[goalIndex]!,
      (u) => u,
      () => { throw new Error("unexpected draft"); },
      prepareWantedPlaces(props),
    );
    const velReqs = reqs.filter((r) => r.part === "linear" || r.part === "angular");
    assert.equal(velReqs.length, 2);
    rootReads = 0;
    const linearRes = velReqs[0]!.test({ start: 0, end: 2 }, () => null);
    const linearReads: number = rootReads;
    assert.equal(linearRes.faults.length, 0);
    rootReads = 0;
    const angularRes = velReqs[1]!.test({ start: 0, end: 2 }, () => null);
    const angularReads: number = rootReads;
    assert.equal(angularRes.faults.length, 0);
    // Shared sight: angular reuses the 6-row sight already measured by linear (0 extra curve reads).
    assert.ok(
      angularReads < linearReads * 0.25,
      `expected angular velocity check to reuse linear sight (${linearReads} reads), got ${angularReads}`,
    );
  });

  test("W30: tableLine and rootWithin binary-search sorted rows and knots", (): void => {
    const rowCount: number = 256;
    const rawRows = new Float64Array(rowCount * 3);
    for (let i: number = 0; i < rowCount; ++i) {
      rawRows[3 * i] = i;
      rawRows[3 * i + 1] = 2 * i + 1;
      rawRows[3 * i + 2] = 5 * i - 3;
    }
    let rowReads: number = 0;
    const rows = new Proxy(rawRows, {
      get(target, key) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++rowReads;
        const value = Reflect.get(target, key, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const line = tableLine(rows, 3, 1, 240.5);
    assert.ok(Math.abs(line.rise - 2) < 1e-12);
    assert.ok(Math.abs(line.base - 1) < 1e-12);
    // Binary search on 256 rows reads <= 25 numbers; linear scan reads > 240.
    assert.ok(rowReads <= 25, `expected <= 25 tableLine reads on 256 rows, got ${rowReads}`);

    const knots = Array.from({ length: 129 }, (_, i) => i);
    const placeRaw: IAutoMovieStagedCurve = drawCurve(() => 0.5, "place", knots);
    let timeReads: number = 0;
    const place: IAutoMovieStagedCurve = {
      ...placeRaw,
      times: new Proxy(placeRaw.times, {
        get(target, key) {
          if (typeof key === "string" && /^[0-9]+$/.test(key)) ++timeReads;
          const value = Reflect.get(target, key, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      }),
    };
    const { staging } = stateBodies({
      bodies: [{ rig: drawChain("box", [{ length: 0.2 }]) }],
      statements: [{
        type: "goal",
        id: "in-box",
        when: spanOf(atMoment("start"), atMoment("last")),
        aim: {
          type: "frame",
          in: { type: "world" },
          frame: onBody("box", "base"),
          hold: { x: { type: "bounded", least: -5, most: 5 } },
        },
      }],
      instants: { start: 0, last: 128 },
    });
    const part: IAutoMovieMotionInterval = { start: 120.2, end: 120.8 };
    const pieces: readonly IAutoMovieResolvedPieces[] = [{
      body: 0,
      interval: { start: 0, end: 128 },
      holder: -1,
      place,
      attitude: standCurve("attitude", [0, 0, 0, 1], { start: 0, end: 128 }),
      coordinates: [null],
      still: new Float64Array(1),
    }];
    const boxGoal = staging.statements.find(({ statement }) => statement.type === "goal")!;
    const ok: boolean | null = rootWithin(boxGoal, pieces, part, weighRows(120.2, [{
      part: "x",
      unit: "m",
      value: 0,
      change: 0,
      pair: 0,
      least: -5,
      most: 5,
      leastRate: 0,
      mostRate: 0,
      tolerance: 0.01,
    }]));
    assert.equal(ok, true);
    // Binary search on 129 knots reads <= 25 times; findIndex reads > 200.
    assert.ok(timeReads <= 25, `expected <= 25 rootWithin time reads on 129 knots, got ${timeReads}`);
  });

  test.each([8, 16])("W33: prepareJoints reuses cuts across %i reads and pacedWay preserves keyed output", (count): void => {
    let reads = 0;
    const interval = { start: 0, end: 1 };
    const joints = prepareJoints(() => {
      ++reads;
      return [{
        body: 0, holder: -1, interval, place: null, attitude: null,
        coordinates: [lineCurve("scalar", 0, 1, [2], [5]), null],
        still: Float64Array.of(0, 7),
      }];
    }, 0);
    const { calls: joinCalls, value: parts } = watchHost(Array.prototype, "join", () => {
      return Array.from({ length: count }, (_, i) => joints(i % 2 ? [0, 1] : [0], interval));
    });
    assert.equal(joinCalls.length, 0, `expected 0 Array.prototype.join calls in prepareJoints, got ${joinCalls.length}`);
    assert.equal(reads, 2);
    for (const [index, part] of parts.entries()) {
      assert.equal(part, parts[index % 2]);
      assert.equal(part.length, 1);
      assert.deepEqual(part[0]!.read().curves.map((curve) => Array.from(curve)),
        index % 2 ? [[2, 3, 0, 0], [7, 0, 0, 0]] : [[2, 3, 0, 0]]);
    }

    let seenName: string = "";
    const paced = pacedWay(
      {
        name: "arm.shoulder",
        kind: "scalar",
        limits: { speed: 10, acceleration: 10 },
        tolerance: 1e-3,
        time: 1e-6,
      },
      {
        name: "base-0",
        order: 0,
        interval: { start: 0, end: 1 },
        yields: false,
        ramp: 0,
        pace: { type: "keyed" },
        keys: [
          { second: 0, value: [0], rate: [0] },
          { second: 1, value: [1], rate: [0] },
        ],
        in: null,
      },
      [0],
      [],
      (name, kind, knots) => {
        seenName = name;
        return knotCurve(kind, knots);
      },
    );
    assert.equal(seenName, "arm.shoulder\0base-0\0scalar");
    assert.deepEqual(paced.end, { second: 1, value: [1], rate: [0] });
    assert.deepEqual(paced.way?.coefficients, Float64Array.of(0, 0, 3, -2));
  });
});
