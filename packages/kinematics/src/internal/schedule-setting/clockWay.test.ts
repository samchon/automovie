import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { IMomentEdge } from "../moment-times/IMomentEdge";
import type { IMomentRow } from "../moment-times/IMomentRow";
import type { IMomentState } from "../moment-times/IMomentState";
import { earliestMoments } from "../moment-times/earliestMoments";
import { heldEdges } from "../moment-times/heldEdges";
import { relaxMoments } from "../moment-times/relaxMoments";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { missStaged } from "../test/missStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { boundKeys } from "./boundKeys";
import { boundPieces } from "./boundPieces";
import { clockWay } from "./clockWay";
import { decidingSeconds } from "./decidingSeconds";

test("a clock over one statement knows which moments its bounds put before, on and behind it", (): void => {
  const { staging } = timeStaging({
    ...TRIAL_SETTING, id: "clock", end: atMoment("end"),
    bodies: [placeBody("body", createRowRig("body", []))],
    statements: [
      momentAt("begin", 0), momentAt("early", 1), momentAt("from", 2), momentAt("also", 2), momentAt("to", 4),
      // Nobody says whether it comes before the end of the way.
      { type: "instant", id: "loose", bounds: [{ after: atMoment("from"), least: 1, most: 9 }] },
      momentAt("end", 20),
      baseOf("moves", "body", spanOf(atMoment("from"), atMoment("to")), [], {
        root: { in: TRIAL_WORLD, keys: [{ at: atMoment("from"), place: TRIAL_ORIGIN }] },
      }),
    ],
  });
  const way: number = staging.statements.findIndex(({ statement }) => statement.type === "base");
  const { seconds } = clockWay(staging, way);
  const on = (id: string): number => seconds[staging.statements.find(({ statement }) => statement.id === id)!.from]!;
  assert.deepEqual(
    ["begin", "early", "from", "also", "to", "loose", "end"].map(on),
    [-1, -1, 0, 0, 1, 2, 2],
  );
  const { from, to } = staging.statements[way]!;
  for (const share of [0, 0.5, 1]) {
    const reversed = clockWay({
      ...staging,
      moments: [...staging.moments, { ...staging.moments[from]!, second: null, between: { from: to, to: from, share } }],
    }, way);
    assert.deepEqual(reversed.seconds.slice(0, -1), seconds);
    assert.equal(reversed.seconds.at(-1), share === 0 ? 1 : share === 1 ? 0 : 2);
  }
});

test("an exact key wins over a later key at the edge of the time tolerance", () => {
  for (const begin of [0, 1]) {
    const result = boundPieces({
      statement: 17,
      curve: {
        kind: "scalar", width: 1, times: Float64Array.of(0, 0.001, 0.01),
        coefficients: Float64Array.of(0, 0, 6e7, -4e10, 20, 0, 0, 0),
      },
      begin, moments: Int32Array.of(0, 1, 2, 3),
      seconds: Float64Array.of(begin, begin + 0.001, begin + 0.001, begin + 0.01),
      tolerance: 0.001,
      limit: { type: "limit", body: "arm", part: "flex", field: "speed", limit: { value: 100, unit: "deg/s" } },
    });
    assert.deepEqual(result.map(({ bound }) => [bound.from, bound.to]), [[0, 2]]);
    assert.ok(Math.abs(result[0]!.bound.least - 0.3) < 1e-12);
  }
});

test("clockWay.prepare reuses the declaration order across statements with zero repeated duration scans", (): void => {
  const { staging } = timeStaging({
    ...TRIAL_SETTING, id: "clock-reuse", end: atMoment("end"),
    bodies: [placeBody("body", createRowRig("body", []))],
    statements: [
      momentAt("begin", 0), momentAt("m1", 1), momentAt("m2", 2), momentAt("m3", 3), momentAt("end", 5),
      baseOf("w1", "body", spanOf(atMoment("begin"), atMoment("m1")), [], { root: { in: TRIAL_WORLD, keys: [{ at: atMoment("begin"), place: TRIAL_ORIGIN }] } }),
      baseOf("w2", "body", spanOf(atMoment("m1"), atMoment("m2")), [], { root: { in: TRIAL_WORLD, keys: [{ at: atMoment("m1"), place: TRIAL_ORIGIN }] } }),
      baseOf("w3", "body", spanOf(atMoment("m2"), atMoment("m3")), [], { root: { in: TRIAL_WORLD, keys: [{ at: atMoment("m2"), place: TRIAL_ORIGIN }] } }),
    ],
  });
  let durationReads: number = 0;
  const counted = {
    ...staging,
    get durations() {
      ++durationReads;
      return staging.durations;
    },
  };
  const prepared = clockWay.prepare(counted);
  assert.equal(durationReads, 1);
  for (const id of ["w1", "w2", "w3"]) {
    const index: number = staging.statements.findIndex(({ statement }) => statement.id === id);
    assert.deepEqual(clockWay(counted, index, prepared), clockWay(staging, index));
  }
  assert.equal(durationReads, 1);
});

test("boundKeys solves feasible straight fastest key segments directly without invoking timeWay", (): void => {
  const rig = createRowRig("arm", ["h0"]);
  for (const midRate of [0, undefined]) {
    const { staging } = timeStaging({
      ...TRIAL_SETTING, id: "fast-keys", end: atMoment("end"),
      bodies: [placeBody("arm", rig, {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("mid", 2), momentAt("end", 6),
        {
          type: "keys", id: "swing", body: "arm", pace: { type: "fastest", speed: 60, acceleration: 30 },
          keys: [
            { at: atMoment("begin"), values: [{ of: "h0", axis: "turn", value: 0 }] },
            { at: atMoment("mid"), values: [{ of: "h0", axis: "turn", value: 30, ...(midRate === undefined ? {} : { rate: midRate }) }] },
            { at: atMoment("end"), values: [{ of: "h0", axis: "turn", value: 240 }] },
          ],
        },
      ],
    });
    let timeWayCalls: number = 0;
    const passes = bindPasses();
    const bounds = boundKeys({
      tell: passes.tell,
      timeWay: (unit, props) => {
        ++timeWayCalls;
        return passes.timeWay(unit, props);
      },
    }, staging);
    assert.equal(timeWayCalls, 0);
    assert.equal(bounds.length, 2);
    const passSpeed: number = midRate === 0 ? 0 : Math.sqrt(2 * 30 * 30);
    const ref1 = AutoMovieKinematicsPathTiming.time({
      along: [{ curve: { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 30, 0, 0) }, speed: null, acceleration: null, braking: null, jerk: null, limit: null }],
      pace: { type: "fastest", speed: 60, acceleration: 30 }, start: 0, end: passSpeed / 30, duration: null, marks: [], rests: [], tolerance: TRIAL_SETTING.tolerance.time,
    });
    const ref2 = AutoMovieKinematicsPathTiming.time({
      along: [{ curve: { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 210, 0, 0) }, speed: null, acceleration: null, braking: null, jerk: null, limit: null }],
      pace: { type: "fastest", speed: 60, acceleration: 30 }, start: passSpeed / 210, end: 0, duration: null, marks: [], rests: [], tolerance: TRIAL_SETTING.tolerance.time,
    });
    assert.ok(ref1.success && ref2.success);
    assert.ok(Math.abs(bounds[0]!.bound.least - ref1.value.least) < 1e-12);
    assert.ok(Math.abs(bounds[1]!.bound.least - ref2.value.least) < 1e-12);
  }
});

test("decidingSeconds queries only statements touching the asked unknowns", (): void => {
  const extra: IAutoMovieStagingStatement[] = Array.from({ length: 24 }, (_, i) =>
    goalOnValue({ id: `other${i}`, at: atMoment("m1"), body: "other", of: "h0", axis: "turn", value: i + 1, spread: 0 }),
  );
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "indexed-deciding", end: atMoment("end"),
    bodies: [
      placeBody("asked", createRowRig("asked", ["h0"]), {}, true),
      placeBody("other", createRowRig("other", ["h0"]), {}, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("m1", 1), momentAt("m2", 2), momentAt("end", 4),
      goalOnValue({ id: "mine", at: atMoment("m2"), body: "asked", of: "h0", axis: "turn", value: 15, spread: 0 }),
      ...extra,
    ],
  });
  let statementReads: number = 0;
  const counted = {
    ...timed,
    staging: {
      ...timed.staging,
      statements: timed.staging.statements.map((one) => new Proxy(one, {
        get(target, prop, receiver) {
          if (prop === "statement") ++statementReads;
          return Reflect.get(target, prop, receiver);
        },
      })),
    },
  };
  const seconds = decidingSeconds(counted, [{ body: 0, root: false, coordinates: Int32Array.of(0) }]);
  assert.deepEqual(seconds, [2]);
  assert.ok(statementReads <= 2, `expected indexed reads <= 2, got ${statementReads}`);
});

test("final closure settles zigzag DAGs in linear O(V + E) topological work and preserves all cyclic, missing-zero, tie, and edit/undo invariants (#8136)", (): void => {
  const mkMoment = (second: number | null = null): IAutoMovieResolvedMoment => ({
    statement: null, side: "at", second, between: null, shift: 0,
  });
  const mkBound = (from: number, to: number, least: number, most: number = Infinity): IAutoMovieResolvedDuration => ({
    from, to, least, most, prefers: null, statement: { path: [`${from}-${to}`], passes: [] }, limit: null,
  });
  // Zigzag order of V = 2N + 1 moments: 0, 2N, 2, 2N-1, 3, ..., N, N+1, 1.
  const zigzagOrder = (n: number): readonly number[] => {
    const order: number[] = [0, 2 * n];
    for (let k: number = 2; k <= n; ++k) order.push(k, 2 * n - k + 1);
    // The last pair already visited N and N + 1. Only the end is left.
    order.push(1);
    return order;
  };
  const runZigzag = (n: number, step: number = 1) => {
    const v: number = 2 * n + 1;
    const order: readonly number[] = zigzagOrder(n);
    assert.equal(order.length, v);
    const rankOf: number[] = new Array<number>(v);
    for (let r: number = 0; r < v; ++r) rankOf[order[r]!] = r;
    const moments: readonly IAutoMovieResolvedMoment[] = Array.from({ length: v }, (_, i) =>
      mkMoment(i === 0 ? 0 : null),
    );
    const durations: readonly IAutoMovieResolvedDuration[] = Array.from({ length: v - 1 }, (_, r) =>
      mkBound(order[r]!, order[r + 1]!, step, Infinity),
    );
    const solved = acceptStaged(AutoMovieKinematicsMomentTimes.solve({
      moments, durations, tolerance: 1e-3, events: [], wanted: [], cuts: [],
    }));
    // Verify published seconds equal step * rank and satisfy every original duration bound.
    for (let i: number = 0; i < v; ++i) {
      assert.equal(solved.seconds[i], step * rankOf[i]!, `zigzag N=${n} moment ${i}`);
    }
    for (const d of durations) {
      const diff: number = solved.seconds[d.to]! - solved.seconds[d.from]!;
      assert.ok(diff >= d.least - 1e-12 && diff <= d.most + 1e-12);
    }

    // Measure actual final-closure work inside earliestMoments vs the permanent old relaxMoments control.
    const rows: readonly IMomentRow[] = durations.map((d, i) => ({
      duration: i, from: d.from, to: d.to, least: d.least, most: d.most,
      own: false, layer: 0, wish: d.least, target: d.least, weight: 1,
    }));
    const state: IMomentState = {
      set: Int32Array.from({ length: v }, (_, i) => i),
      shift: new Float64Array(v),
      times: Float64Array.from({ length: v }, (_, i) => step * rankOf[i]!),
    };
    const stats = { dag: false, visited: 0, relaxed: 0 };
    const dagSeconds: Float64Array = earliestMoments(rows, state, 0, 1e-9, stats);
    assert.equal(stats.dag, true);
    assert.equal(stats.visited, v);
    assert.equal(stats.relaxed, 2 * n);

    // Permanent old-path control: run relaxMoments directly on the exact same held-edge adjacency
    // and count double-sweep slot checks (2 * V * (N + 1) = 306 at N=8, 1122 at N=16).
    const edges: readonly IMomentEdge[] = heldEdges(rows, [], 0, state);
    let oldSlotReads: number = 0;
    const rawLeaving: IMomentEdge[][] = Array.from({ length: v }, (): IMomentEdge[] => []);
    for (const e of edges) rawLeaving[e.from]!.push(e);
    const countedLeaving: readonly (readonly IMomentEdge[])[] = rawLeaving.map((list) =>
      new Proxy(list, {
        get(target, prop, receiver) {
          if (prop === Symbol.iterator) ++oldSlotReads;
          return Reflect.get(target, prop, receiver);
        },
      }),
    );
    const oldEarly: Float64Array = new Float64Array(v);
    relaxMoments(countedLeaving, 0, oldEarly, 1e-9);
    assert.deepEqual(dagSeconds, oldEarly);
    assert.deepEqual(dagSeconds, solved.seconds);
    return { v, dagRelaxed: stats.relaxed, dagVisited: stats.visited, oldSlotReads, seconds: solved.seconds };
  };

  const small = runZigzag(8, 1);
  const large = runZigzag(16, 1);
  assert.equal(small.dagRelaxed, 16);
  assert.equal(large.dagRelaxed, 32);
  assert.ok(small.oldSlotReads > small.dagVisited * 2, `old path quadratic control at N=8: ${small.oldSlotReads}`);
  assert.ok(large.oldSlotReads > large.dagVisited * 4, `old path quadratic control at N=16: ${large.oldSlotReads}`);

  // Cold / repeated / edited / undone parity through public MomentTimes.solve.
  const repeat = runZigzag(8, 1);
  assert.deepEqual(repeat.seconds, small.seconds);
  const edited = runZigzag(8, 2);
  assert.equal(edited.seconds[1], 32);
  const undone = runZigzag(8, 1);
  assert.deepEqual(undone.seconds, small.seconds);

  // Edge-case controls required by #8136 study:
  // 1. Disconnected diamond (two separate DAG components, one not touching owner 0).
  const diamondMoments = [mkMoment(0), mkMoment(), mkMoment(), mkMoment(), mkMoment(), mkMoment()];
  const diamondDurations = [
    mkBound(0, 2, 1), mkBound(0, 3, 2), mkBound(2, 1, 3), mkBound(3, 1, 1),
    mkBound(4, 5, 2.5),
  ];
  const diamond = acceptStaged(AutoMovieKinematicsMomentTimes.solve({
    moments: diamondMoments, durations: diamondDurations, tolerance: 1e-3, events: [], wanted: [], cuts: [],
  }));
  assert.deepEqual([...diamond.seconds], [0, 4, 1, 2, 0, 2.5]);

  // 2. Compact graph missing owner 0: active owners are {2, 3}, owner 0 is absent -> dense[0] === -1,
  //    must NOT pin dense index 0 (owner 2) to 0 when floor = 5!
  const missingZeroState: IMomentState = {
    set: Int32Array.of(0, 0, 2, 3),
    shift: Float64Array.of(0, 10, 0, 0),
    times: Float64Array.of(0, 10, 5, 8),
  };
  const missingZeroRows: readonly IMomentRow[] = [
    { duration: 0, from: 2, to: 3, least: 3, most: Infinity, own: false, layer: 0, wish: 3, target: 3, weight: 1 },
  ];
  const missingZeroStats = { dag: false, visited: 0, relaxed: 0 };
  const missingZeroOut = earliestMoments(missingZeroRows, missingZeroState, 5, 1e-9, missingZeroStats);
  assert.equal(missingZeroStats.dag, true);
  assert.deepEqual([...missingZeroOut], [0, 10, 5, 8]);

  // 3. Ties below slack (1e-12 step with slack 1e-9): strict DAG closure preserves distinct values.
  const tightState: IMomentState = {
    set: Int32Array.of(0, 1, 2),
    shift: Float64Array.of(0, 0, 0),
    times: Float64Array.of(0, 1e-12, 2e-12),
  };
  const tightRows: readonly IMomentRow[] = [
    { duration: 0, from: 0, to: 1, least: 1e-12, most: Infinity, own: false, layer: 0, wish: 1e-12, target: 1e-12, weight: 1 },
    { duration: 1, from: 1, to: 2, least: 1e-12, most: Infinity, own: false, layer: 0, wish: 1e-12, target: 1e-12, weight: 1 },
  ];
  const tightOut = earliestMoments(tightRows, tightState, 0, 1e-9);
  assert.equal(tightOut[1], 1e-12);
  assert.equal(tightOut[2], 2e-12);

  // 4. Joined owners with member shifts + inactive moments.
  const joinedState: IMomentState = {
    set: Int32Array.of(0, 1, 1, 3, 4),
    shift: Float64Array.of(0, 0, 0.5, 0, 0),
    times: Float64Array.of(0, 2, 2.5, 5, 0),
  };
  const joinedRows: readonly IMomentRow[] = [
    { duration: 0, from: 0, to: 1, least: 2, most: Infinity, own: false, layer: 0, wish: 2, target: 2, weight: 1 },
    { duration: 1, from: 2, to: 3, least: 2.5, most: Infinity, own: false, layer: 0, wish: 2.5, target: 2.5, weight: 1 },
  ];
  const joinedOut = earliestMoments(joinedRows, joinedState, 0, 1e-9);
  assert.deepEqual([...joinedOut], [0, 2, 2.5, 5, 0]);

  // 5. Reversed numbering (high -> low indices) DAG.
  const rev = acceptStaged(AutoMovieKinematicsMomentTimes.solve({
    moments: [mkMoment(0), mkMoment(), mkMoment(), mkMoment()],
    durations: [mkBound(0, 3, 1), mkBound(3, 2, 1.5), mkBound(2, 1, 2)],
    tolerance: 1e-3, events: [], wanted: [], cuts: [],
  }));
  assert.deepEqual([...rev.seconds], [0, 4.5, 2.5, 1]);

  // 6. Finite upper bound (paired reverse edges -> rejects DAG fast and falls back to relaxMoments).
  const finite = acceptStaged(AutoMovieKinematicsMomentTimes.solve({
    moments: [mkMoment(0), mkMoment(), mkMoment()],
    durations: [mkBound(0, 2, 1, 2), mkBound(2, 1, 1, 2), mkBound(0, 1, 0, 3)],
    tolerance: 1e-3, events: [], wanted: [], cuts: [],
  }));
  assert.deepEqual([...finite.seconds], [0, 2, 1]);

  // 7. Positive ring (contradicting cycle -> falls back and preserves conflict finding & unmet index).
  const ring = missStaged(AutoMovieKinematicsMomentTimes.solve({
    moments: [mkMoment(0), mkMoment(), mkMoment()],
    durations: [mkBound(0, 2, 2, Infinity), mkBound(2, 1, 2, Infinity), mkBound(0, 1, 0, 3)],
    tolerance: 1e-3, events: [], wanted: [], cuts: [],
  }));
  assert.equal(ring.errors.length, 1);
  assert.equal(ring.errors[0]!.kind, "conflict");
  assert.deepEqual([...ring.value.unmet], [2]);
  assert.deepEqual([...ring.value.seconds], [0, 4, 2]);
});
