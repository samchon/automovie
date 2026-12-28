import type { IAutoMovieRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import { holdLocks } from "../joint-keeping/holdLocks";
import { layBase } from "../root-carrying/layBase";
import { stretchPhases } from "../schedule-setting/stretchPhases";
import { stretchTimes } from "../schedule-setting/stretchTimes";
import type { ISpanWork } from "../span-correcting/ISpanWork";
import { correctSpans } from "../span-correcting/correctSpans";
import { cutSpans } from "../span-correcting/cutSpans";
import { easeInteriorNear } from "../span-correcting/easeInteriorNear";
import { halveSpan } from "../span-correcting/halveSpan";
import { leastApart } from "../span-correcting/leastApart";
import { planSpans } from "../span-correcting/planSpans";
import { solveSpan } from "../span-correcting/solveSpan";
import type { IReplay } from "../span-recalling/IReplay";
import { recallPoses } from "../target-solving/recallPoses";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { addOver } from "../test/trial/addOver";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { checkMovement } from "./checkMovement";
import { playMovement } from "./playMovement";
import { retimeCorrections } from "./retimeCorrections";

/** An axis with a declared rate at each end, or with those two rates left free. */
function onAxis(
  acceleration: number,
  end: number,
  distance: number,
  rate: number | null,
  turn: boolean,
  work: (timed: ITimed) => void,
  middle?: number,
  pace: "keyed" | "eased" = "keyed",
): void {
  const row: IAutoMovieRig = createRowRig("rail", ["shaft"], {
    acceleration, ...(acceleration === 2 ? { speed: 3 } : {}),
  });
  const rig: IAutoMovieRig = {
    ...row,
    joints: row.joints!.map((joint) => {
      assert.equal(joint.motion.type, "axes");
      return {
        ...joint,
        motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({
          ...axis, motion: turn ? "turn" as const : "slide" as const,
          range: turn ? { least: -360, most: 360 } : { least: -5, most: 5 },
        })) },
      };
    }),
  };
  const key = (at: string, value: number) => ({
    at: atMoment(at), values: [{ of: "shaft", axis: "turn", value, ...(rate === null ? {} : { rate }) }],
  });
  withTimed({
    ...TRIAL_SETTING, id: "axis", end: atMoment("end"),
    bodies: [placeBody("rail", rig, {}, true)],
    statements: [
      momentAt("start", 0), momentAt("end", end),
      ...(middle === undefined ? [] : [momentAt("middle", end / 2)]),
      { type: "keys", id: "boundary", body: "rail", pace: { type: pace },
        keys: [key("start", 0), ...(middle === undefined ? [] : [key("middle", middle)]), key("end", distance)] },
    ],
  }, work);
}

function correctedAxis(timed: ITimed, times: number[], coefficients: number[]): IMovement {
  const base = acceptStaged(layBase(timed));
  const curve: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.from(times), coefficients: Float64Array.from(coefficients),
  };
  const piece = { ...base.pieces[0]!, coordinates: [curve] };
  return {
    ...base, pieces: [piece], led: [], masses: [],
    corrections: [{ ...piece, place: null, attitude: null }],
  };
}

/** Solve the one independent span from scratch at every look, without the owner's join shortcut. */
function fullAxis(timed: ITimed, whole: IMovement) {
  let movement = whole;
  let works: readonly ISpanWork[] = [];
  for (;;) {
    const look = acceptStaged(checkMovement(timed, movement, 0, null));
    const spans = cutSpans(timed, 0, look.checked);
    const plan = planSpans(
      works, spans, look.checked, false, ["rail"], [], [], timed.staging.staging.tolerance,
      undefined, look.timing.splits, ({ unknowns }) => leastApart(timed.staging, unknowns),
    );
    if (plan.works === null) {
      for (const work of works)
        for (const finding of work.findings) timed.passes.tell(finding);
      return { movement, look, rounds: plan.ended };
    }
    assert.equal(plan.works.length, 1);
    const solved = acceptStaged(solveSpan(timed, whole, plan.works[0]!, []));
    works = [solved];
    movement = acceptStaged(playMovement(timed, {
      ...whole, corrections: [...whole.corrections, ...solved.corrections],
    }));
  }
}

/** Compare complete solves, ordinary corrections and the compiler's actual pose history. */
function correctAxis(timed: ITimed, whole: IMovement, complete: boolean, before?: IReplay.IHistory | null) {
  const calls: number[][] = [];
  const findings: Parameters<ITimed["passes"]["tell"]>[] = [];
  const replay: IReplay | undefined = before === undefined ? undefined : {
    now: { folds: [], targets: [], spans: [] }, ...(before === null ? {} : { before }),
  };
  const measured: ITimed = {
    ...timed,
    ...(replay ? { replay } : {}),
    passes: {
      ...timed.passes,
      ...(replay ? recallPoses(timed.passes, replay) : {}),
      tell: (...args) => { findings.push(args); },
      joinPoses: (request) => {
        calls.push(request.knots.map(({ second }) => second));
        return timed.passes.joinPoses(request);
      },
    },
  };
  const corrected = complete ? fullAxis(measured, whole)
    : acceptStaged(correctSpans(measured, whole, 0, [], { growths: 0, known: [] }));
  const { movement, rounds, look: { timing, checked } } = corrected;
  return { calls, movement, history: replay?.now, result: {
    pieces: movement.pieces, rounds, findings, timing: timing.findings, violations: checked.violations,
  } };
}

for (const [direction, acceleration] of [[1, 2], [-1, 2], [1, 4]] as const)
  test(`fixed endpoint acceleration preserves the improving split (${direction} m, ${acceleration} m/s2)`, () => {
    onAxis(acceleration, 1, direction, 0, false, (timed) => {
      const whole = correctedAxis(timed, [0, 1], [0, 0, 3 * direction, -2 * direction]);
      const first = acceptStaged(checkMovement(timed, whole, null, null));
      const { checked, timing } = first;
      const before = timing.findings.map(({ segments, reason }) => ({ segments: [...segments], reason }));
      const misses = checked.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
      assert.equal(misses.length, 2);
      for (const [i, miss] of misses.entries()) {
        near(miss.remains.value, (i === 0 ? direction : -direction) * (6 - acceleration), 0, "played cubic peak");
        assert.equal(miss.remains.unit, "m/s2");
        const index = checked.violations.indexOf(miss);
        assert.equal(timing.coordinates[index], 0);
        assert.equal(timing.measured[index], miss);
      }
      const asked = stretchPhases(timed, timing.violations, TRIAL_SETTING.tolerance.time);
      if (acceleration === 2) {
        assert.equal(asked.length, 1);
        const { from, to, least } = asked[0]!.bound;
        assert.equal(timed.schedule.seconds[from], 0);
        assert.equal(timed.schedule.seconds[to], 1);
        assert.ok(least > 1.4 && least <= Math.sqrt(2));
        const fixed = timing.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
        let phaseReads: number = 0;
        const clock = {
          ...timed, schedule: { ...timed.schedule, get phases() { ++phaseReads; return timed.schedule.phases; } },
        };
        for (const side of fixed)
          assert.deepEqual(stretchPhases(clock, [side], TRIAL_SETTING.tolerance.time), asked);
        assert.deepEqual(stretchPhases(clock, fixed, TRIAL_SETTING.tolerance.time), asked);
        assert.equal(phaseReads, 0, "a fixed-rate request does not scale a phase");
        assert.deepEqual(timing.findings.map(({ segments }) => segments), [
          ["statements", 2, "keys", 0, "values", 0],
          ["statements", 2, "keys", 1, "values", 0],
        ]);
        for (const { reason } of timing.findings)
          assert.match(reason, /0 s to 1 s.*boundary.*key 0.*boundary.*key 1.*m for displacement.*m\/s2/);
      } else {
        assert.deepEqual(asked, []);
        assert.deepEqual(timing.findings, []);
      }
      const spans = timed.steps.flatMap((_, step) => cutSpans(timed, step, checked));
      const started = planSpans([], spans, checked, true, ["rail"]);
      assert.equal(started.works?.length, 1, "the failed clock must still admit curvature refinement");
      const pending = started.works![0]!;
      const { span } = pending;
      let attempts: number = 0;
      const initial = {
        ...pending,
        span: { ...span, get bends() { ++attempts; return span.bends ?? []; } },
      };
      const nextStep = planSpans(
        [initial], spans, checked, true, ["rail"], [], [], timed.staging.staging.tolerance,
        undefined, timing.splits,
      );
      assert.deepEqual(nextStep.ended, []);
      assert.equal(nextStep.works?.length, 1);
      const work = nextStep.works![0]!;
      assert.equal(attempts, 1, "the two signed misses nominate one switch");
      assert.deepEqual(work.between, [0.5]);
      const spent = halveSpan({
        ...initial, halved: [span.interval, span.interval, span.interval],
      }, misses, ["rail"], undefined, undefined, timing.splits);
      assert.deepEqual(spent.ended.map(({ remains }) => remains), misses.map(({ remains }) => remains));
      assert.equal(attempts, 3, "a blocked switch still owes both signed residuals");
      const pose = acceptStaged(easeInteriorNear(timed, whole.pieces, span.unknowns, work.between[0]!));
      assert.ok(pose);
      near(pose.bodies[0]!.values[0]!, direction / 2, 0, "half of the displacement");
      near(pose.bodies[0]!.rates![0]!, 2 * direction, 0, "height of the speed triangle");

      const split = correctedAxis(timed, [0, 0.5, 1], [0, 0, 2, 0, 0.5, 2, -2, 0].map((v) => direction * v));
      const next = acceptStaged(checkMovement(timed, split, null, null));
      // Play the solver's own correction independently of the analytic
      // drawing. Matching values and slopes at both ends of each cubic
      // determine both pieces, including the two one-sided accelerations.
      const solved = acceptStaged(solveSpan(timed, whole, work, []));
      near(solved.knots.find(({ second }) => second === 0.5)!.pose.bodies[0]!.rates![0]!,
        2 * direction, 0, "the free midpoint keeps its new rate through the pose solve");
      const joined = acceptStaged(playMovement(timed, {
        ...whole, corrections: [...whole.corrections, ...solved.corrections],
      }));
      const actual = acceptStaged(checkMovement(timed, joined, null, first));
      const curve = joined.pieces[0]!.coordinates[0]!;
      assert.deepEqual(curve.times, split.pieces[0]!.coordinates[0]!.times);
      for (const [second, side] of [[0, "right"], [0.5, "left"], [0.5, "right"], [1, "left"]] as const) {
        const sample = (movement: IMovement) => acceptStaged(readPose({
          passes: timed.passes, staging: timed.staging, pieces: movement.pieces, bodies: [0], second, side,
        })).bodies[0]!;
        const expected = sample(split);
        const obtained = sample(joined);
        near(obtained.values[0]!, expected.values[0]!, 0, "solved position");
        near(obtained.rates![0]!, expected.rates![0]!, 0, "solved rate");
      }
      assert.deepEqual(actual.checked.violations, next.checked.violations);
      assert.deepEqual(actual.timing.findings, next.timing.findings);
      const full = correctAxis(timed, whole, true);
      const reduced = correctAxis(timed, whole, false);
      assert.deepEqual(reduced.result, full.result);
      assert.ok(reduced.calls.length < full.calls.length);
      const fresh = correctAxis(timed, whole, false, null);
      assert.deepEqual(fresh.result, full.result);
      assert.deepEqual(fresh.calls, reduced.calls);
      assert.ok(fresh.history?.spans.length);
      const restored = correctAxis(timed, whole, false, fresh.history);
      assert.deepEqual(restored.result, full.result);
      assert.deepEqual(restored.calls, []);
      assert.equal(reduced.result.violations.length, next.checked.violations.length);
      for (const [index, violation] of reduced.result.violations.entries()) {
        const expected = next.checked.violations[index]!.remains;
        assert.equal(violation.remains.unit, expected.unit);
        near(violation.remains.value, expected.value, 1e-12, "residual after refinement");
      }
      // Every cubic of the final correction is fixed by the four
      // endpoint readings. Check both sides at every extra solve too.
      const endpoints = reduced.result.pieces[0]!.coordinates[0]!.times;
      assert.ok(endpoints.includes(0.5));
      for (const second of endpoints)
        for (const side of ["left", "right"] as const) {
          if ((second === 0 && side === "left") || (second === 1 && side === "right")) continue;
          const played = acceptStaged(readPose({
            passes: timed.passes, staging: timed.staging, pieces: reduced.movement.pieces, bodies: [0], second, side,
          })).bodies[0]!;
          const elapsed = Math.min(second, 1 - second);
          const way = 2 * elapsed * elapsed;
          near(played.values[0]!, direction * (second < 0.5 ? way : 1 - way), 1e-14, "final position");
          near(played.rates![0]!, direction * 4 * elapsed, 1e-14, "final velocity");
        }
      const edited = acceptStaged(checkMovement(timed, split, null, first));
      assert.deepEqual(edited.pieces, next.pieces);
      assert.deepEqual(edited.checked.violations, next.checked.violations);
      assert.deepEqual(edited.timing.violations, next.timing.violations);
      assert.deepEqual(edited.timing.findings, next.timing.findings);
      assert.deepEqual(first.timing.findings.map(({ segments, reason }) => ({ segments, reason })), before);
      const played = acceptStaged(readPose({
        passes: timed.passes, staging: timed.staging, pieces: edited.pieces, bodies: [0], second: 0.5, side: "left",
      }));
      near(played.bodies[0]!.values[0]!, pose.bodies[0]!.values[0]!, 0, "played value at the switch");
      near(played.bodies[0]!.rates![0]!, pose.bodies[0]!.rates![0]!, 0, "played speed at the switch");
      const rest = next.checked.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
      assert.equal(rest.length, acceleration === 2 ? 2 : 0);
      for (const [i, miss] of rest.entries())
        near(miss.remains.value, (i === 0 ? direction : -direction) * 2, 0, "residual after lowering peak to four");
      assert.deepEqual(next.timing.findings.map(({ segments }) => segments), timing.findings.map(({ segments }) => segments));
    }, undefined, "eased");
  });

test("fixed endpoint acceleration rejects the old clock before solving and stops at the accepted tolerance", () => {
  for (const count of [4, 8]) {
    let checks = 0;
    let clocks = 0;
    let poses = 0;
    let joins = 0;
    let polynomials = 0;
    const state = { durations: [], limits: new Map(), wanted: [], counts: new Map() };
    for (let i = 0; i < count; ++i) {
      const direction = i % 2 ? -1 : 1;
      onAxis(2, 2, direction, 0, false, (long) => {
        const observe = (timed: ITimed): ITimed => ({
          ...timed,
          passes: {
            ...timed.passes,
            solvePose: (...args) => { ++poses; return timed.passes.solvePose(...args); },
            joinPoses: (props) => { ++joins; return timed.passes.joinPoses(props); },
            checkBase: (...args) => {
              ++checks;
              const result = timed.passes.checkBase(...args);
              if (!result.success) return result;
              const ranges = result.value.ranges?.map((row) => ({
                ...row, get coefficients(): Float64Array {
                  ++polynomials;
                  return row.coefficients;
                },
              }));
              return { ...result, value: { ...result.value, ranges } };
            },
          },
        });
        const clock = (timed: ITimed, movement: IMovement) => acceptStaged(correctSpans(
          observe(timed), movement, 0, [], {
            growths: 0, known: [],
            stretch: (misses) => stretchTimes(timed, state, 0, misses, (requested) => {
              ++clocks;
              assert.equal(requested.durations.length, 1);
              const { least } = requested.durations[0]!.bound;
              assert.ok(least > 1.4 && least <= Math.sqrt(2));
              return { success: true, value: long };
            }, "before"),
          },
        ));
        onAxis(2, 1, direction, 0, false, (short) => {
          const whole = correctedAxis(short, [0, 1], [0, 0, direction * 3, direction * -2]);
          const rejected = clock(short, whole);
          assert.equal(rejected.next?.timed, long);
          assert.equal(rejected.movement, whole);
          assert.deepEqual(rejected.works, []);
          assert.equal(rejected.look.timing.findings.length, 2);
          assert.deepEqual(rejected.look.checked.violations.map(({ remains }) => remains.value),
            [4 * direction, -4 * direction]);
        }, undefined, "eased");
        const safe = correctedAxis(long, [0, 2], [0, 0, direction * 0.75, direction * -0.25]);
        const accepted = clock(long, safe);
        assert.equal(accepted.movement, safe);
        assert.equal(accepted.next, undefined);
        assert.deepEqual(accepted.works, []);
        assert.deepEqual(accepted.look.checked.violations, []);
        assert.deepEqual(accepted.look.timing.findings, []);
      }, undefined, "eased");
    }
    assert.deepEqual({ checks, clocks, poses, joins, polynomials },
      { checks: 2 * count, clocks: count, poses: 0, joins: 0, polynomials: count });
  }
});

test("fixed endpoint acceleration keeps an authored keyed pace through the interior", () => {
  onAxis(2, 1, 1, 0, false, (timed) => {
    const whole = correctedAxis(timed, [0, 1], [0, 0, 3, -2]);
    const { checked } = acceptStaged(checkMovement(timed, whole, null, null));
    const spans = timed.steps.flatMap((_, step) => cutSpans(timed, step, checked));
    const work = planSpans([], spans, checked, true, ["rail"]).works![0]!;
    const solved = acceptStaged(solveSpan(timed, whole, { ...work, between: [0.5] }, []));
    const middle = solved.knots.find(({ second }) => second === 0.5)!;
    near(middle.pose.bodies[0]!.rates![0]!, 1.5, 0, "keyed Hermite derivative");
    const joined = acceptStaged(playMovement(timed, {
      ...whole, corrections: [...whole.corrections, ...solved.corrections],
    }));
    const played = acceptStaged(checkMovement(timed, joined, null, null));
    assert.deepEqual(played.checked.violations, checked.violations);
  });
});

test("fixed endpoint acceleration retries the new midpoint but joins identical failed endpoints once", () => {
  let before: IReplay.IHistory | null = null;
  for (const [end, rate, coefficients] of [
    [1, 0, [0, 0, 3, -2]],
    [1, 0.25, [0, 0.25, 2.25, -1.5]],
    [0.5, 0, [0, 0, 12, -16]],
  ] as const) {
    const maximum: number = 4 * (1 - rate * end) / (end * end);
    onAxis(maximum, end, 1, rate, false, (timed) => {
      const whole = correctedAxis(timed, [0, end], [...coefficients]);
      const reference = correctAxis(timed, whole, true);
      const narrowed = correctAxis(timed, whole, false);
      assert.deepEqual(narrowed.result, reference.result);
      assert.deepEqual(reference.calls, [[0, end], [0, end], [0, end / 2, end]]);
      assert.deepEqual(narrowed.calls, [[0, end], [0, end / 2, end]]);
      const replayed = correctAxis(timed, whole, false, before);
      assert.deepEqual(replayed.result, reference.result);
      assert.deepEqual(replayed.calls, narrowed.calls);
      assert.ok(replayed.history);
      before = replayed.history;
      assert.deepEqual(narrowed.result.violations, []);
      assert.deepEqual(narrowed.result.pieces[0]!.coordinates[0]!.times, Float64Array.of(0, end / 2, end));
    }, undefined, "eased");
  }
});

test("fixed endpoint acceleration joins only changed clocks across a sequence of compiler replays", () => {
  for (const count of [4, 8]) {
    let before: IReplay.IHistory | null = null;
    let full = 0;
    let changed = 0;
    let unchanged = 0;
    for (let i = 0; i < count; ++i) {
      const end = i % 2 ? 0.5 : 1;
      onAxis(4 / (end * end), end, 1, 0, false, (timed) => {
        const movement = correctedAxis(timed, [0, end], [0, 0, 3 / (end * end), -2 / (end * end * end)]);
        const reference = correctAxis(timed, movement, true);
        const next = correctAxis(timed, movement, false, before);
        assert.ok(next.history);
        const same = correctAxis(timed, movement, false, next.history);
        assert.ok(same.history);
        before = same.history;
        assert.deepEqual(next.result, reference.result);
        assert.deepEqual(same.result, reference.result);
        assert.deepEqual(next.calls, [[0, end], [0, end / 2, end]]);
        full += reference.calls.length;
        changed += next.calls.length;
        unchanged += same.calls.length;
      }, undefined, "eased");
    }
    assert.deepEqual({ full, changed, unchanged }, { full: 3 * count, changed: 2 * count, unchanged: 0 });
  }
});

test("fixed endpoint acceleration prepares the same failed correction once and reopens changed inputs", () => {
  function attempts(
    timed: ITimed, movement: IMovement, expected: number, conflicts: number,
    blows: Parameters<typeof retimeCorrections>[3] = [],
    choices: number = expected,
  ): void {
    const { checked } = acceptStaged(checkMovement(timed, movement, null, null));
    const misses = checked.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
    assert.equal(misses.length, 2);
    let read: number = 0;
    const ranges = checked.ranges!.map((stretch) => ({
      ...stretch, get coefficients(): Float64Array {
        ++read;
        return stretch.coefficients;
      },
    }));
    // The two signed misses request the same interval. A replay with a new
    // knot must read both polynomial pieces, each exactly once.
    const timing = retimeCorrections(timed, movement, { ...checked, ranges }, blows);
    assert.equal(read, expected);
    assert.equal(timing.findings.length, conflicts);
    assert.deepEqual(timing.measured.map(({ remains }) => remains), checked.violations.map(({ remains }) => remains));
    const independent = retimeCorrections(timed, movement, checked, blows);
    assert.deepEqual(timing.findings, independent.findings);
    assert.deepEqual(timing.violations, independent.violations);
    if (choices === 0) {
      assert.equal(timing.splits, undefined);
      return;
    }
    assert.ok(timing.splits);
    const curve = movement.pieces[0]!.coordinates[0]!;
    const initial = planSpans([], checked.spans, checked, true, ["rail"]);
    assert.equal(initial.works?.length, 1);
    const { span } = initial.works![0]!;
    const knots = Array.from(curve.times.slice(1, -1), (second) => ({
      second, asked: [], parts: [], pose: acceptStaged(readPose({
        passes: timed.passes, staging: timed.staging, pieces: movement.pieces,
        bodies: [0], second, side: "right",
      })),
    }));
    let switches: number = 0;
    const changed = halveSpan({
      span: { ...span, get bends() { ++switches; return span.bends ?? []; } },
      knots, between: knots.map(({ second }) => second), corrections: [], swings: [], findings: [], halved: [], under: null,
    }, timing.measured.filter(({ of }) => of.type === "limit" && of.field === "acceleration"),
    ["rail"], undefined, undefined, timing.splits);
    assert.equal(switches, choices, "each new gap gets its own correction");
    assert.equal(changed.work.between.length, 2 * knots.length + 1);
    if (knots.length === 0) near(changed.work.between[0]!, curve.times[1]! / 2, 0, "switch on this clock");
  }
  onAxis(2, 1, 1, 0, false, (timed) => {
    const original = correctedAxis(timed, [0, 1], [0, 0, 3, -2]);
    attempts(timed, original, 1, 2);
    attempts(timed, correctedAxis(timed, [0, 0.5, 1], [0, 0, 2, 0, 0.5, 2, -2, 0]), 2, 2);
    // An impulse between the two keys permits a velocity jump even when
    // this particular drawing happened to have matching one-sided rates.
    attempts(timed, original, 0, 0, [{ second: 0.5, bodies: [0] }]);
    attempts(timed, original, 1, 2);
  });
  onAxis(2, 1, 1, 0.5, false, (timed) =>
    attempts(timed, correctedAxis(timed, [0, 1], [0, 0.5, 1.5, -1]), 1, 0));
  onAxis(2, 1.5, 1, 0, false, (timed) =>
    attempts(timed, correctedAxis(timed, [0, 1.5], [0, 0, 4 / 3, -16 / 27]), 1, 0));
  onAxis(2, 1, 1, null, false, (timed) =>
    attempts(timed, correctedAxis(timed, [0, 1], [0, 0, 3, -2]), 0, 0));
  onAxis(2, 1, 1, 0, false, (timed) =>
    attempts(timed, correctedAxis(timed, [0, 1], [0, -0.25, 3.5, -2.25]), 1, 0, [], 0));
});

test("fixed endpoint acceleration leaves a simultaneous free coordinate open to its own refinement", () => {
  const rig = createRowRig("pair", ["declared", "free"], { acceleration: 20 });
  withTimed({
    ...TRIAL_SETTING, id: "pair", end: atMoment("end"), bodies: [placeBody("pair", rig, {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      { type: "keys", id: "fixed", body: "pair", pace: { type: "keyed" }, keys: [
        { at: atMoment("begin"), values: [{ of: "declared", axis: "turn", value: 0, rate: 0 }] },
        { at: atMoment("end"), values: [{ of: "declared", axis: "turn", value: 10, rate: 0 }] },
      ] },
    ],
  }, (timed) => {
    const base = acceptStaged(layBase(timed));
    const piece = {
      ...base.pieces[0]!,
      coordinates: [10, 5].map((distance): IAutoMovieStagedCurve => ({
        kind: "scalar", width: 1, times: Float64Array.of(0, 1),
        coefficients: Float64Array.of(0, 0, 3 * distance, -2 * distance),
      })),
    };
    const movement: IMovement = {
      ...base, pieces: [piece], corrections: [{ ...piece, place: null, attitude: null }], led: [], masses: [],
    };
    const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
    const selected = timed.steps.flatMap((_, step) => cutSpans(timed, step, checked));
    const axes: number[] = [];
    for (const [index, miss] of checked.violations.entries()) {
      if (miss.of.type !== "limit" || miss.of.field !== "acceleration") continue;
      assert.ok(selected.some(({ violations }) => violations.includes(index)));
      const axis = timing.coordinates[index]!;
      axes.push(axis);
      assert.equal(timing.splits?.has(miss), axis === 0);
      near(Math.abs(miss.remains.value), axis === 0 ? 40 : 10, 0, "each coordinate retains its own peak");
    }
    assert.deepEqual(axes.sort(), [0, 0, 1, 1]);
    assert.equal(timing.findings.length, 2);
    assert.equal(stretchPhases(timed, timing.violations, TRIAL_SETTING.tolerance.time).length, 1);
  });
});

test("fixed endpoint acceleration keeps two distinct sources in clock order", () => {
  const rig = createRowRig("disc", ["pivot"], { acceleration: 20 });
  const endpoint = (id: string, value: number) => ({
    type: "keys" as const, id, body: "disc", pace: { type: "keyed" as const },
    keys: [{ at: atMoment(id === "leave" ? "begin" : "end"),
      values: [{ of: "pivot", axis: "turn", value, rate: 0 }] }],
  });
  const pair = [endpoint("leave", 0), endpoint("arrive", 10)];
  for (const rows of [pair, [...pair].reverse()])
    withTimed({
      ...TRIAL_SETTING, id: "ends", end: atMoment("end"), bodies: [placeBody("disc", rig, {}, true)],
      statements: [momentAt("begin", 0), momentAt("end", 1), ...rows],
    }, (timed) => {
      const movement = correctedAxis(timed, [0, 1], [0, 0, 30, -20]);
      const { timing } = acceptStaged(checkMovement(timed, movement, null, null));
      assert.deepEqual(timing.findings.map(({ segments }) => segments), pair.map((source) =>
        ["statements", rows.indexOf(source) + 2, "keys", 0, "values", 0]));
      for (const finding of timing.findings) assert.match(finding.reason, /leave.*arrive.*deg for displacement/);
      const requests = stretchPhases(timed, timing.violations, TRIAL_SETTING.tolerance.time);
      assert.equal(requests.length, 1);
      assert.ok(requests[0]!.bound.least > 1.2);
    });
});

test("instant position goals leave both guide tangents free on the original clock", () => {
  const rig = createRowRig("disc", ["pivot"], { acceleration: 1 });
  for (const sign of [1, -1]) {
    const goal = (id: string, value: number) => goalOnValue({
      id: `pose-${id}`, at: atMoment(id), body: "disc", of: "pivot", axis: "turn", value, spread: 0,
    });
    withTimed({
      ...TRIAL_SETTING, id: "guides", end: atMoment("end"), bodies: [placeBody("disc", rig, {}, true)],
      statements: [momentAt("begin", 0), momentAt("end", 1), goal("begin", 0), goal("end", sign)],
    }, (timed) => {
      const movement = correctedAxis(timed, [0, 1], [0, 0, 3 * sign, -2 * sign]);
      const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
      const misses = checked.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
      assert.deepEqual(misses.map(({ remains }) => remains.value), [5 * sign, -5 * sign]);
      assert.ok(misses.every(({ certain }) => certain === 0));
      assert.deepEqual(stretchPhases(timed, timing.violations, TRIAL_SETTING.tolerance.time), []);
      assert.deepEqual(timing.findings, []);
      const constant = correctedAxis(timed, [0, 1], [0, sign, 0, 0]);
      assert.deepEqual(acceptStaged(checkMovement(timed, constant, null, null)).checked.violations, []);
    });
  }
});

test("fixed endpoint acceleration spans an independent position pin without prescribing its velocity", () => {
  const rig = createRowRig("disc", ["pivot"], { acceleration: 20 });
  withTimed({
    ...TRIAL_SETTING, id: "pinned", end: atMoment("end"), bodies: [placeBody("disc", rig, {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("hold", 0.5), momentAt("end", 1),
      { type: "keys", id: "rest", body: "disc", pace: { type: "keyed" }, keys: [
        { at: atMoment("begin"), values: [{ of: "pivot", axis: "turn", value: 0, rate: 0 }] },
        { at: atMoment("end"), values: [{ of: "pivot", axis: "turn", value: 10, rate: 0 }] },
      ] },
      goalOnValue({
        id: "pin", at: atMoment("hold"), body: "disc", of: "pivot", axis: "turn", value: 5, spread: 0,
      }),
    ],
  }, (timed) => {
    const movement = correctedAxis(timed, [0, 0.5, 1], [0, 0, 30, -20, 5, 15, 0, -20]);
    const { timing } = acceptStaged(checkMovement(timed, movement, null, null));
    assert.deepEqual(timing.findings.map(({ segments }) => segments), [0, 1].map((key) =>
      ["statements", 3, "keys", key, "values", 0]));
    assert.equal(timing.splits, undefined, "the centre already has a required pose");
    const requests = stretchPhases(timed, timing.violations, TRIAL_SETTING.tolerance.time);
    assert.equal(requests.length, 1);
    const { from, to, least } = requests[0]!.bound;
    assert.equal(timed.schedule.seconds[from], 0);
    assert.equal(timed.schedule.seconds[to], 1);
    assert.ok(least > 1.2);
    const uncut = correctedAxis(timed, [0, 1], [0, 0, 30, -20]);
    const { checked, timing: fresh } = acceptStaged(checkMovement(timed, uncut, null, null));
    let visits: number = 0;
    const ranges = checked.ranges!.map((row) => ({
      ...row, get coefficients(): Float64Array {
        ++visits;
        return row.coefficients;
      },
    }));
    const shared = retimeCorrections(timed, uncut, { ...checked, ranges }, []);
    assert.equal(visits, 1, "both halves of a polynomial share the same measured allowance");
    assert.deepEqual(shared.findings, fresh.findings);
    assert.deepEqual(shared.findings.map(({ segments }) => segments), timing.findings.map(({ segments }) => segments));
    // Translating coefficients at a cut changes their rounding allowance.
    // Compare the resulting necessary times against the analytic limit.
    const duration = stretchPhases(timed, shared.violations, TRIAL_SETTING.tolerance.time);
    assert.equal(duration.length, 1);
    assert.ok(1.2 < duration[0]!.bound.least && duration[0]!.bound.least <= Math.sqrt(8 / 5));
  });
});

test("fixed endpoint acceleration keeps signed velocity changes even with zero travel", () => {
  const rig = createRowRig("disc", ["pivot"], { acceleration: 20 });
  for (const rate of [-15, 15])
    withTimed({
      ...TRIAL_SETTING, id: "reversal", end: atMoment("end"), bodies: [placeBody("disc", rig, {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        { type: "keys", id: "return", body: "disc", pace: { type: "keyed" }, keys: [
          { at: atMoment("begin"), values: [{ of: "pivot", axis: "turn", value: 0, rate }] },
          { at: atMoment("end"), values: [{ of: "pivot", axis: "turn", value: 0, rate: -rate }] },
        ] },
      ],
    }, (timed) => {
      const movement = correctedAxis(timed, [0, 1], [0, rate, -rate, 0]);
      const { timing } = acceptStaged(checkMovement(timed, movement, null, null));
      assert.equal(timing.findings.length, 2);
      for (const { reason } of timing.findings) assert.match(reason, /deg\/s for rate change/);
      assert.equal(timing.splits, undefined);
      const asked = stretchPhases(timed, timing.violations, TRIAL_SETTING.tolerance.time);
      assert.equal(asked.length, 1);
      assert.ok(1.49 < asked[0]!.bound.least && asked[0]!.bound.least <= 1.5);
    });
});

test("fixed endpoint acceleration at a single rest cannot scale the other endpoint's prescribed speed", () => {
  const rig = createRowRig("disc", ["pivot"], { acceleration: 1 });
  for (const sign of [1, -1])
    for (const end of [1, 1.25])
      withTimed({
        ...TRIAL_SETTING, id: "rest", end: atMoment("end"), bodies: [placeBody("disc", rig, {}, true)],
        statements: [
          momentAt("begin", 0), momentAt("end", end),
          { type: "keys", id: "depart", body: "disc", pace: { type: "keyed" }, keys: [
            { at: atMoment("begin"), values: [{ of: "pivot", axis: "turn", value: 0, rate: 0 }] },
            { at: atMoment("end"), values: [{ of: "pivot", axis: "turn", value: sign * 1.25, rate: sign * 1.25 }] },
          ] },
        ],
      }, (timed) => {
        // At 1.25 s, t²/2 arrives with the required rate and a value
        // within 0.46875 degrees of the requested position.
        const coefficients = end === 1 ? [0, 0, 2.5, -1.25] : [0, 0, 0.5, 0];
        const movement = correctedAxis(timed, [0, end], coefficients.map((value) => sign * value));
        const { timing, checked } = acceptStaged(checkMovement(timed, movement, null, null));
        const requests = stretchPhases(timed, timing.violations, TRIAL_SETTING.tolerance.time);
        if (end === 1) {
          assert.equal(timing.findings.length, 2);
          assert.equal(requests.length, 1);
          assert.ok(1.24 < requests[0]!.bound.least && requests[0]!.bound.least <= 1.25);
        } else {
          assert.deepEqual(checked.violations, []);
          assert.deepEqual(requests, []);
        }
      });
});

test("fixed endpoint acceleration cannot demand more time when a shorter clock works", () => {
  onAxis(2, 1, 1, 2, false, (timed) => {
    const movement = correctedAxis(timed, [0, 1], [0, 2, -3, 2]);
    const { timing } = acceptStaged(checkMovement(timed, movement, null, null));
    assert.equal(timing.findings.length, 2);
    assert.deepEqual(stretchPhases(timed, timing.violations, TRIAL_SETTING.tolerance.time), []);
  });
  onAxis(2, 0.5, 1, 2, false, (timed) => {
    const movement = correctedAxis(timed, [0, 0.5], [0, 2, 0, 0]);
    const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
    assert.deepEqual(checked.violations, []);
    assert.deepEqual(timing.findings, []);
  });
});

test("fixed endpoint acceleration retains keys after the held prefix across layer cuts", () => {
  onAxis(2, 1, 1, 0, false, (whole) => {
    const begin = whole.schedule.seconds.indexOf(0.5);
    assert.ok(begin >= 0);
    const timed = { ...whole, begin };
    const movement = correctedAxis(timed, [0, 0.5, 0.75, 1], [
      0, 0, 0, 0, 0, 0, 12, -16, 0.5, 3, 0, -16,
    ]);
    const original = movement.corrections[0]!;
    const curve = original.coordinates[0]!;
    const sections = [1, 2].map((index) => ({
      ...original, interval: { start: curve.times[index]!, end: curve.times[index + 1]! },
      coordinates: [{
        ...curve, times: curve.times.slice(index, index + 2),
        coefficients: curve.coefficients.slice(4 * index, 4 * index + 4),
      }],
    }));
    const { timing } = acceptStaged(checkMovement(timed, { ...movement, corrections: sections }, null, null));
    assert.deepEqual(timing.findings.map(({ segments }) => segments), [1, 2].map((key) =>
      ["statements", 3, "keys", key, "values", 0]));
    const asked = stretchPhases(timed, timing.violations, TRIAL_SETTING.tolerance.time);
    assert.equal(asked.length, 1);
    assert.equal(timed.schedule.seconds[asked[0]!.bound.from], 0.5);
    assert.equal(timed.schedule.seconds[asked[0]!.bound.to], 1);
    assert.ok(asked[0]!.bound.least > 1);
  }, 0);
});

test("fixed endpoint acceleration uses the largest allowance over the actual stretches and overlapping phases", () => {
  onAxis(2, 1, 5 / 8, 0, false, (timed) => {
    // Split the same cubic just before 1 ms. A phase that ends at this
    // knot admits a larger acceleration than one spanning the whole second.
    const cut: number = 1 / 1024;
    const movement = correctedAxis(timed, [0, cut, 1], [
      0, 0, 15 / 8, -5 / 4,
      cut * cut * (15 / 8 - 5 / 4 * cut), 15 / 4 * cut * (1 - cut), 15 / 8 - 15 / 4 * cut, -5 / 4,
    ]);
    const { checked } = acceptStaged(checkMovement(timed, movement, null, null));
    const phase = timed.schedule.phases[0]!;
    const short = { ...phase, interval: { start: 0, end: cut } };
    const tail = { ...phase, interval: { start: cut, end: 1 } };
    const long = { ...phase, interval: { start: 0, end: 1 } };
    const decide = (phases: ITimed["schedule"]["phases"]) => retimeCorrections(
      { ...timed, schedule: { ...timed.schedule, phases } }, movement, checked, [],
    );
    assert.deepEqual(decide([short, tail]).findings, []);
    assert.equal(decide([long]).findings.length, 2);
    assert.deepEqual(decide([short, long, tail]).findings, decide([long]).findings);
    assert.deepEqual(decide([long, short, tail]).findings, decide([long]).findings);
    const uncut = correctedAxis(timed, [0, 1], [0, 0, 15 / 8, -5 / 4]);
    const original = acceptStaged(checkMovement(timed, uncut, null, null));
    const repartition = (phases: ITimed["schedule"]["phases"]) => retimeCorrections(
      { ...timed, schedule: { ...timed.schedule, phases } }, uncut, original.checked, [],
    );
    assert.deepEqual(repartition([short, tail]).findings, []);
    assert.deepEqual(repartition([tail, short]).findings, []);
    assert.deepEqual(repartition([long, short, tail]).findings, repartition([long]).findings);
    assert.equal(repartition([long]).findings.length, 2);
  });
});

test("fixed endpoint acceleration defers overwritten rates and encloses both tolerated positions", () => {
  const cases = [
    { limit: 2.5, last: null, previous: 0, conflict: false },
    { limit: 2.5, last: 0, previous: null, conflict: true },
    { limit: 63 / 32, last: 63 / 32, previous: null, conflict: false },
  ];
  let deferred: number = 0;
  for (const { limit, last, previous, conflict } of cases) {
    const row = createRowRig("rail", ["shaft"], { acceleration: limit });
    const key = (at: string, value: number, rate: number | null) => ({
      at: atMoment(at), values: [{ of: "shaft", axis: "turn", value, ...(rate === null ? {} : { rate }) }],
    });
    withTimed({
      ...TRIAL_SETTING, id: "overwrite", end: atMoment("end"), bodies: [placeBody("rail", row, {}, true)],
      statements: [
        momentAt("start", 0), momentAt("end", 1),
        { type: "keys", id: "boundary", body: "rail", pace: { type: "eased" },
          tolerance: { angle: 1 / 128 },
          keys: [key("start", 0, 0), key("end", 1, previous), key("end", 1, last)] },
      ],
    }, (timed) => {
      const rate = last ?? 0;
      const whole = correctedAxis(timed, [0, 1], [0, 0, 3 - rate, rate - 2]);
      const { checked, timing } = acceptStaged(checkMovement(timed, whole, null, null));
      const missed = checked.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
      assert.ok(missed.length > 0);
      assert.ok(missed.every(({ certain }) => !certain));
      if (conflict) {
        assert.deepEqual(timing.findings.map(({ segments }) => segments), [0, 2].map((index) =>
          ["statements", 2, "keys", index, "values", 0]));
        return;
      }
      assert.deepEqual(timing.findings, []);
      assert.deepEqual(stretchPhases(timed, timing.violations, TRIAL_SETTING.tolerance.time), []);
      // With an open terminal rate t² works. With rate 63/32 the
      // two extreme permitted positions admit constant acceleration.
      const feasible = correctedAxis(timed, [0, 1], last === null ? [0, 0, 1, 0] : [1 / 128, 0, 63 / 64, 0]);
      const played = acceptStaged(checkMovement(timed, feasible, null, null));
      assert.deepEqual(played.checked.violations.filter(({ of }) => of.type === "limit"), []);
      ++deferred;
    });
  }
  assert.equal(deferred, 2);
});

test("fixed endpoint acceleration distinguishes a key on the sum from the movement below an addition", () => {
  onAxis(1, 1, 2, 1, false, (timed) => {
    const movement = correctedAxis(timed, [0, 1], [0, 1, 3, -2]);
    const line: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 1, 0, 0),
    };
    const combined: IMovement = {
      ...movement,
      corrections: correctedAxis(timed, [0, 1], [0, 0, 3, -2]).corrections,
      added: { ...movement.added, parts: [{ body: 0, coordinate: 0, statement: 2, curve: line }] },
    };
    const { checked, timing } = acceptStaged(checkMovement(timed, combined, null, null));
    assert.deepEqual(timing.findings.map(({ segments }) => segments), [0, 1].map((index) =>
      ["statements", 2, "keys", index, "values", 0]));
    assert.deepEqual(stretchPhases(timed, timing.violations, TRIAL_SETTING.tolerance.time), []);
    const measured = checked.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
    assert.equal(measured.length, 2);
    near(measured[0]!.remains.value, 5, 0, "positive acceleration above the limit");
    near(measured[1]!.remains.value, -5, 0, "negative acceleration below the limit");
  });
});

test("fixed endpoint acceleration proves secants only across a continuous velocity", () => {
  onAxis(2, 1, 0, null, false, (timed) => {
    const movement = correctedAxis(timed, [0, 0.5, 1], [0, 0, 12, -16, 1, 0, -12, 16]);
    const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
    assert.deepEqual(timing.findings.map(({ segments }) => segments), [0, 1, 2].map((key) =>
      ["statements", 3, "keys", key, "values", 0]));
    for (const finding of timing.findings) assert.match(finding.reason, /m\/s for secants/);
    assert.deepEqual(stretchPhases(timed, timing.violations, TRIAL_SETTING.tolerance.time), []);
    const reads: number[] = [];
    const counted = { ...checked, ranges: checked.ranges!.map((one) => ({
      ...one, get coefficients(): Float64Array {
        reads.push(one.start);
        return one.coefficients;
      },
    })) };
    assert.deepEqual(retimeCorrections(timed, movement, counted, []).findings, timing.findings);
    assert.deepEqual(reads, [0, 0.5], "all four signed peaks use the same two checked stretches");
    reads.length = 0;
    const impact = retimeCorrections(timed, movement, counted, [{ second: 0.5, bodies: [0] }]);
    assert.deepEqual(reads, [], "an allowed jump rules out this certificate before reading the drawing");
    assert.deepEqual(impact.findings, []);
    assert.deepEqual(stretchPhases(timed, impact.violations, TRIAL_SETTING.tolerance.time), []);
    const reversed = correctedAxis(timed, [0, 0.5, 1], [0, 1, 2, 0, 1, -3, 2, 0]);
    const jumped = acceptStaged(checkMovement(timed, reversed, null, null));
    assert.ok(jumped.checked.violations.some(({ of }) => of.type === "limit" && of.field === "acceleration"));
    assert.deepEqual(jumped.timing.findings, []);
  }, 1);
});

test("fixed endpoint acceleration follows independent position pins across correction layers", () => {
  const rig = createRowRig("table", ["axle"], { acceleration: 16 });
  const pin = (id: string, value: number, tolerance: number) => {
    const goal = goalOnValue({
      id: `pin-${id}`, at: atMoment(id), body: "table", of: "axle",
      axis: "turn", value, spread: 0,
    });
    assert.equal(goal.aim.type, "measure");
    return { ...goal, aim: { ...goal.aim, tolerance } };
  };
  for (const tolerance of [1, 8]) {
    withTimed({
      ...TRIAL_SETTING, id: "pins", end: atMoment("end"),
      bodies: [placeBody("table", rig, {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("centre", 0.5), momentAt("end", 1),
        pin("begin", 0, tolerance), pin("centre", 8, tolerance), pin("end", 0, tolerance),
      ],
    }, (timed) => {
      const whole = correctedAxis(timed, [0, 0.5, 1], [0, 0, 96, -128, 8, 0, -96, 128]);
      const part = whole.corrections[0]!;
      const curve = part.coordinates[0]!;
      const split: IMovement = {
        ...whole,
        corrections: [0, 1].map((i) => ({
          ...part, interval: { start: i / 2, end: (i + 1) / 2 },
          coordinates: [{ ...curve, times: curve.times.slice(i, i + 2), coefficients: curve.coefficients.slice(i * 4, i * 4 + 4) }],
        })),
      };
      const first = acceptStaged(checkMovement(timed, whole, null, null));
      const divided = acceptStaged(checkMovement(timed, split, null, null));
      assert.deepEqual(divided.timing.findings, first.timing.findings);
      assert.deepEqual(first.timing.findings.map(({ segments }) => segments), tolerance === 8 ? [] :
        [3, 4, 5].map((index) => ["statements", index, "aim", "within"]));
    });
  }
});

test("fixed endpoint acceleration reads each polynomial once for overlapping pairs and triples", () => {
  for (const count of [4, 8]) {
    const times = Array.from({ length: count + 1 }, (_, i) => i);
    const angle = (second: number) => second % 2 === 0 ? 0 : second === 3 ? 12 : 8;
    const rig = createRowRig("swivel", ["joint"], { acceleration: 4 });
    withTimed({
      ...TRIAL_SETTING, id: "turns", end: atMoment(`at-${count}`),
      bodies: [placeBody("swivel", rig, {}, true)],
      statements: [
        ...times.map((second) => momentAt(`at-${second}`, second)),
        { type: "keys", id: "cycle", body: "swivel", pace: { type: "keyed" },
          keys: times.map((second) => ({
            at: atMoment(`at-${second}`),
            values: [{ of: "joint", axis: "turn", value: angle(second), rate: 0 }],
          })) },
      ],
    }, (timed) => {
      const movement = correctedAxis(timed, times, times.slice(0, -1).flatMap((index) => {
        const delta = angle(index + 1) - angle(index);
        return [angle(index), 0, 3 * delta, -2 * delta];
      }));
      const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
      const visits: number[] = [];
      const ranges = checked.ranges!.map((one) => ({
        ...one, get coefficients(): Float64Array {
          visits.push(one.start);
          return one.coefficients;
        },
      }));
      const counted = retimeCorrections(timed, movement, { ...checked, ranges }, []);
      assert.deepEqual(visits, times.slice(0, -1));
      assert.deepEqual(counted.findings, timing.findings);
      assert.deepEqual(counted.violations, timing.violations);
      assert.equal(counted.findings.length, 2 * count);
      const asked = stretchPhases(timed, counted.violations, TRIAL_SETTING.tolerance.time);
      assert.ok(asked[2]!.bound.least > asked[0]!.bound.least);
      assert.equal(asked[2]!.bound.least, asked[3]!.bound.least);
      assert.deepEqual(asked.map(({ bound }) => [
        timed.schedule.seconds[bound.from], timed.schedule.seconds[bound.to],
      ]), times.slice(0, -1).map((second) => [second, second + 1]));
    });
  }
});

test("fixed endpoint acceleration defers a periodic turn through zero", () => {
  onAxis(4, 1, 359, 0, true, (timed) => {
    // A negative one-degree turn with peak acceleration four has the same endpoint.
    const movement = correctedAxis(timed, [0, 1], [0, 0, 1077, -718]);
    const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
    assert.ok(checked.violations.some(({ of }) => of.type === "limit" && of.field === "acceleration"));
    assert.deepEqual(timing.findings, []);
    assert.equal(timing.splits, undefined);
    assert.deepEqual(stretchPhases(timed, timing.violations, TRIAL_SETTING.tolerance.time), []);
  });
});

test("fixed endpoint acceleration checks absolute rates again on the new clock", () => {
  onAxis(1, 1, 2, 1, false, (timed) => {
    const whole = correctedAxis(timed, [0, 1], [0, 1, 3, -2]);
    const { timing } = acceptStaged(checkMovement(timed, whole, null, null));
    const asked = stretchPhases(timed, timing.violations, TRIAL_SETTING.tolerance.time);
    assert.equal(asked.length, 1);
    assert.ok(1.45 < asked[0]!.bound.least && asked[0]!.bound.least < 1.5);
    const pose = acceptStaged(easeInteriorNear(timed, whole.pieces, [
      { body: 0, root: false, coordinates: Int32Array.of(0) },
    ], 0.5));
    near(pose!.bodies[0]!.rates![0]!, 3, 0, "best peak speed at the original time");
  });
  for (const [end, rate, distance, coefficients] of [
    [1.5, 1, 2, [0, 1, 4 / 9, 0, 1, 5 / 3, -4 / 9, 0]],
    [2, 0, 1, [0, 0, 0.5, 0, 0.5, 1, -0.5, 0]],
  ] as const)
    onAxis(1, end, distance, rate, false, (timed) => {
      const movement = correctedAxis(timed, [0, end / 2, end], [...coefficients]);
      const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
      assert.deepEqual(checked.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration"), []);
      assert.deepEqual(timing.findings, []);
      assert.deepEqual(stretchPhases(timed, timing.violations, TRIAL_SETTING.tolerance.time), []);
    });
});

// The correction 3t² - 2t³ has acceleration 6 at the start. Two quadratics
// 2t² and 1 - 2(1-t)² meet the same rests in one second at acceleration 4.
// At 1/8 s the correction has reached 11/256. If that value is required,
// the mean with decreasing weight gives a necessary acceleration of 5.5.
for (const mark of ["whole", "split", "other", "asked", "fast", "unrelated grip", "unrelated release"] as const)
  test(`the time needed by a correction follows the stated poses (${mark})`, (): void => {
    const arm = createReachRig("arm", ["x", "y"], 1, 0);
    const rig: IAutoMovieRig = {
      ...arm,
      joints: arm.joints!.map((one) => {
        assert.equal(one.motion.type, "axes");
        return { ...one, motion: { ...one.motion, axes: one.motion.axes.map((axis) => ({ ...axis, speed: 2, acceleration: 5 })) } };
      }),
    };
    const goal = (of: string, at: string, value: number) => goalOnValue({
      id: `want-${at}`, at: atMoment(at), body: "arm", of, axis: "turn", value, spread: 0,
    });
    const fast = mark === "fast";
    const separate = mark === "unrelated grip" || mark === "unrelated release";
    withTimed({
      ...TRIAL_SETTING, id: "correction", end: atMoment("end"),
      bodies: [
        placeBody("arm", rig, {}, true),
        ...(separate ? [
          placeGround(),
          placeBody("press", createReachRig("press", ["y"], 2, 0), {
            place: { position: { x: 0, y: 0, z: -2 }, rotation: turnBy("z", 180) },
          }, true),
        ] : []),
      ],
      statements: [
        momentAt("start", 0), momentAt("end", 1),
        ...(separate ? [
          momentAt("contact", 1 / 8),
          meetAt("bearing", mark === "unrelated grip"
            ? spanOf(atMoment("contact"), atMoment("end"))
            : spanOf(atMoment("start"), atMoment("contact")),
          onBody("ground", "floor"), onBody("press", "tip")),
        ] : []),
        ...(mark === "asked" || mark === "other" ? [
          momentAt("inside", 1 / 8),
          mark === "asked" ? goal("h0", "inside", 11 / 256) : goal("h1", "inside", 0),
        ] : []),
        goal("h0", "end", fast ? 3 : 1),
      ],
    }, (timed) => {
      const base = acceptStaged(layBase(timed));
      const curve: IAutoMovieStagedCurve = {
        kind: "scalar", width: 1,
        times: mark === "whole" ? Float64Array.of(0, 1) : Float64Array.of(0, 1 / 8, 1),
        coefficients: fast ? Float64Array.of(0, 3, 0, 0, 3 / 8, 3, 0, 0)
          : mark === "whole" ? Float64Array.of(0, 0, 3, -2)
          : Float64Array.of(0, 0, 3, -2, 11 / 256, 21 / 32, 9 / 4, -2),
      };
      const piece = { ...base.pieces[0]!, coordinates: [curve, null] };
      const movement: IMovement = {
        ...base, pieces: [piece, ...base.pieces.slice(1)], led: [], masses: [],
        corrections: [{ ...piece, place: null, attitude: null }],
      };
      const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
      const measured = checked.violations.filter(({ of }) => of.type === "limit" && of.field === (fast ? "speed" : "acceleration"));
      assert.equal(Math.max(...measured.map(({ remains }) => remains.value)), 1, "keep the actual violation");
      const retimed = timing.violations.filter(({ of }) => of.type === "limit" && of.field === (fast ? "speed" : "acceleration"));
      assert.deepEqual(retimed.map(({ remains }) => remains), measured.map(({ remains }) => remains));
      const asked = stretchPhases(timed, retimed, TRIAL_SETTING.tolerance.time);
      if (fast) assert.deepEqual(asked.map(({ bound }) => bound.least), [1.5]);
      else if (mark === "asked") assert.deepEqual(asked.map(({ bound }) => bound.least), [Math.sqrt(5.5 / 5) / 8]);
      else assert.deepEqual(asked, []);

      // The refinement decision comes first. A knot used only to draw the
      // curve must leave the violation open to a different joint path.
      const first = measured[0]!;
      const index = checked.violations.indexOf(first);
      const selected = timed.steps.flatMap((_, step) => cutSpans(timed, step, checked))
        .some(({ violations }) => violations.includes(index));
      assert.deepEqual(
        { selected, needsTime: (first.certain ?? 0) > 0 },
        { selected: !fast && mark !== "asked", needsTime: fast || mark === "asked" },
        `first violation at ${first.worst} with bound excess ${first.certain}`,
      );
    });
  });

// Two constant accelerations of magnitude 4 reach 1/32 at 1/8 s, then
// finish at rest at 1 s. The interval [1/32, 14/256] permits this motion.
// A pin at 11/256 does not, irrespective of the way the drawing was split.
for (const split of ["one correction", "two corrections", "an approach"] as const)
  for (const target of ["none", "range", "pin"] as const)
    test(`a timing bound needs a forced value across ${split} (${target})`, (): void => {
      const row = createRowRig("axle", ["hinge"], { speed: 2, acceleration: 5 });
      const goal = (at: string, value: number, spread: number) => goalOnValue({
        id: `goal-${at}`, at: atMoment(at), body: "axle", of: "hinge", axis: "turn", value, spread,
      });
      withTimed({
        ...TRIAL_SETTING, id: "closing", end: atMoment("end"),
        bodies: [placeBody("axle", row, {}, true)],
        statements: [
          momentAt("start", 0), momentAt("edge", 1 / 8), momentAt("end", 1),
          ...(target === "none" ? [] : [goal("edge", 11 / 256, target === "pin" ? 0 : 3 / 256)]),
          goal("end", 1, 0),
        ],
      }, (timed) => {
        const base = acceptStaged(layBase(timed));
        const times = Float64Array.of(0, 1 / 8, 1);
        const coefficients = Float64Array.of(0, 0, 3, -2, 11 / 256, 21 / 32, 9 / 4, -2);
        const section = (from: number, to: number) => ({
          ...base.pieces[0]!, interval: { start: times[from]!, end: times[to]! },
          place: null, attitude: null,
          coordinates: [{
            kind: "scalar" as const, width: 1 as const, times: times.slice(from, to + 1), coefficients: coefficients.slice(4 * from, 4 * to),
          }],
        });
        const whole = section(0, 2);
        const movement: IMovement = {
          ...base, led: [], masses: [],
          pieces: [{ ...base.pieces[0]!, coordinates: whole.coordinates }],
          ...(split === "an approach" ? { stated: [{ ...base.stated[0]!, coordinates: whole.coordinates }] } : {}),
          corrections: split === "an approach" ? [] : split === "one correction" ? [whole] : [section(0, 1), section(1, 2)],
        };
        const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
        const limits = timing.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
        assert.deepEqual(checked.violations.filter(({ of }) => of.type === "limit").map(({ remains }) => remains.value), [1, -1]);
        assert.deepEqual(stretchPhases(timed, limits, TRIAL_SETTING.tolerance.time).map(({ bound }) => bound.least),
          target === "pin" ? [Math.sqrt(5.5 / 5) / 8] : [], JSON.stringify(limits));
      });
    });

// The cubic travels 64 degrees from rest to rest, peaking at 96 deg/s.
// A trapezoid reaching 80 deg/s in 0.2 s and braking for the final 0.2 s
// reaches 12 and 52 degrees at the quarter marks. Fixing 10 and 54
// instead forces 44 degrees of travel in the middle half-second.
for (const direction of [-1, 1])
  for (const mark of ["free", "range", "pin"] as const)
    test(`a speed bound follows the required travel between quarter marks (${direction}, ${mark})`, (): void => {
      const rig = createRowRig("table", ["swivel"], { speed: 80 });
      const goal = (at: string, value: number, spread: number) => goalOnValue({
        id: `goal-${at}`, at: atMoment(at), body: "table", of: "swivel", axis: "turn", value: value * direction, spread,
      });
      const spread = mark === "range" ? 2 : 0;
      withTimed({
        ...TRIAL_SETTING, id: "sweep", end: atMoment("end"), bodies: [placeBody("table", rig, {}, true)],
        statements: [
          momentAt("begin", 0), momentAt("early", 0.25), momentAt("late", 0.75), momentAt("end", 1),
          ...(mark === "free" ? [] : [goal("early", 10, spread), goal("late", 54, spread)]),
          goal("end", 64, 0),
        ],
      }, (timed) => {
        const base = acceptStaged(layBase(timed));
        const curve: IAutoMovieStagedCurve = {
          kind: "scalar", width: 1, times: Float64Array.of(0, 0.25, 0.75, 1),
          coefficients: Float64Array.from([0, 0, 192, -128, 10, 72, 96, -128, 54, 72, -96, -128], (v) => direction * v),
        };
        const piece = { ...base.pieces[0]!, coordinates: [curve] };
        const movement: IMovement = {
          ...base, led: [], masses: [], pieces: [piece], corrections: [{ ...piece, place: null, attitude: null }],
        };
        const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
        const measured = checked.violations.filter(({ of }) => of.type === "limit" && of.field === "speed");
        assert.equal(measured.length, 1);
        near(measured[0]!.remains.value, direction * 16, 0, "signed excess at the peak");
        const asked = stretchPhases(timed, timing.violations, TRIAL_SETTING.tolerance.time);
        assert.equal(asked.length, mark === "pin" ? 1 : 0);
        if (mark === "pin") {
          const { from, to, least } = asked[0]!.bound;
          assert.equal(timed.schedule.seconds[from], 0.25);
          assert.equal(timed.schedule.seconds[to], 0.75);
          near(least, 0.55, TRIAL_SETTING.tolerance.time, "44 degrees at 80 degrees per second");
        }
      });
    });

// At the far end the same cubic is 11/256 short of its rest value.
// A held position through 7/8, in contrast, leaves just 1/8 for that distance.
for (const mark of ["synthetic knot", "a true hold"] as const)
  test(`the final interval follows ${mark} on a single hinge`, (): void => {
    const held: boolean = mark === "a true hold";
    const row = createRowRig("gate", ["pin"], { speed: 2, acceleration: 5 });
    const goal = (id: string, value: number) => goalOnValue({
      id, at: atMoment("end"), body: "gate", of: "pin", axis: "turn", value, spread: 0,
    });
    withTimed({
      ...TRIAL_SETTING, id: "closing", end: atMoment("end"),
      bodies: [placeBody("gate", row, {}, true)],
      statements: [
        momentAt("start", 0), momentAt("end", 1),
        ...(held ? [
          momentAt("release", 7 / 8),
          { ...goal("stay", 0), when: spanOf(atMoment("start"), atMoment("release")) },
        ] : []),
        goal("finish", held ? 11 / 256 : 1),
      ],
    }, (timed) => {
      const base = acceptStaged(layBase(timed));
      const curve: IAutoMovieStagedCurve = {
        kind: "scalar", width: 1, times: Float64Array.of(0, 7 / 8, 1),
        coefficients: held
          ? Float64Array.of(0, 0, 0, 0, 0, 0, 3, -2)
          : Float64Array.of(0, 0, 3, -2, 245 / 256, 21 / 32, -9 / 4, -2),
      };
      const piece = { ...base.pieces[0]!, coordinates: [curve] };
      const movement: IMovement = {
        ...base, pieces: [piece], led: [], masses: [], corrections: [{ ...piece, place: null, attitude: null }],
      };
      const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
      const limits = checked.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
      const last = limits.at(-1)!;
      // The same magnitude is missed on opposite sides of the acceleration band.
      assert.equal(last.remains.value, held ? 1 : -1);
      const adjusted = timing.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
      const asked = stretchPhases(timed, adjusted, TRIAL_SETTING.tolerance.time);
      assert.deepEqual(asked.map(({ bound }) => bound.least), held ? [Math.sqrt(5.5 / 5) / 8] : []);
      assert.equal((last.certain ?? 0) > 0, held);
    });
  });

// Split exactly the same polynomial between two layers. A simultaneous
// key of another coordinate must not turn the drawing knot into a pose.
for (const layer of ["stated", "raised", "addition", "addition with a goal", "other key", "own key"] as const)
  test(`only an independent pose constrains coincident knots (${layer})`, (): void => {
    const row = createRowRig("shaft", ["main", "other"], { speed: 2, acceleration: 5 });
    const added = layer === "addition" || layer === "addition with a goal";
    const keyed = layer === "own key" || layer === "other key";
    const required = layer === "own key" || layer === "addition with a goal";
    const key = (at: string, of: string, value: number, rate = 0) => ({
      at: atMoment(at), values: [{ of, axis: "turn", value, rate }],
    });
    const whole = spanOf(atMoment("start"), atMoment("end"));
    withTimed({
      ...TRIAL_SETTING, id: "layers", end: atMoment("end"),
      bodies: [placeBody("shaft", row, {}, true)],
      statements: [
        momentAt("start", 0), momentAt("middle", 1 / 8), momentAt("end", 1),
        ...(added ? [addOver("extra", "shaft", "main", whole,
          { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0 }] })] : []),
        ...(layer === "addition with a goal" ? [goalOnValue({
          id: "pose", at: atMoment("middle"), body: "shaft", of: "main", axis: "turn",
          value: 11 / 256 + 1 / 32, spread: 0,
        })] : []),
        ...(keyed ? [{
          type: "keys" as const, id: "keys", body: "shaft", pace: { type: "keyed" as const },
          keys: [
            key("start", "main", 0),
            required ? key("middle", "main", 11 / 256, 21 / 32) : key("middle", "other", 0),
            key("end", "main", 1),
          ],
        }] : []),
      ],
    }, (timed) => {
      const base = acceptStaged(layBase(timed));
      const knots = Float64Array.of(0, 1 / 8, 1);
      const cubic = Float64Array.of(0, 0, 3, -2, 11 / 256, 21 / 32, 9 / 4, -2);
      const line = Float64Array.of(0, 1 / 4, 0, 0, 1 / 32, 1 / 4, 0, 0);
      const curve = (coefficients: Float64Array): IAutoMovieStagedCurve => ({
        kind: "scalar", width: 1, times: knots, coefficients,
      });
      const piece = (coefficients: Float64Array) => ({
        ...base.pieces[0]!, coordinates: [curve(coefficients), null],
      });
      const half = cubic.map((value) => value / 2);
      const split = layer === "stated" || layer === "raised";
      const difference = { ...piece(split ? half : cubic), place: null, attitude: null };
      const movement: IMovement = {
        ...base, led: [], masses: [], corrections: [difference],
        pieces: [piece(added ? cubic.map((value, i) => value + line[i]!) : cubic)],
        stated: layer === "stated" ? [piece(half)] : base.stated,
        raised: layer === "raised" ? [difference] : [],
        added: added ? { ...base.added, parts: [{ statement: 3, body: 0, coordinate: 0, curve: curve(line) }] } : base.added,
      };
      const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
      const limits = checked.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
      assert.equal(limits[0]!.remains.value, 1);
      assert.equal(limits.at(-1)!.remains.value, -1);
      assert.deepEqual(timing.findings, []);
      const adjusted = timing.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
      const asked = stretchPhases(timed, adjusted, TRIAL_SETTING.tolerance.time);
      assert.deepEqual({
        early: (limits[0]!.certain ?? 0) > 0,
        durations: asked.map(({ bound }) => bound.least),
      }, { early: required, durations: required ? [Math.sqrt(5.5 / 5) / 8] : [] });
    });
  });

for (const boundary of ["resumed", "locked"] as const)
  test(`the finished prefix fixes the next interval (${boundary})`, (): void => {
    const row = createRowRig("spindle", ["pin"], { speed: 2, acceleration: 5 });
    const locked = boundary === "locked";
    withTimed({
      ...TRIAL_SETTING, id: "tail", end: atMoment("end"),
      bodies: [placeBody("spindle", row, {}, true)],
      statements: [
        momentAt("start", 0), momentAt("release", 7 / 8), momentAt("end", 1),
        ...(locked ? [{
          type: "lock" as const, id: "clamp", during: spanOf(atMoment("start"), atMoment("release")),
          coordinates: [{ body: "spindle", of: "pin", axis: "turn" }],
        }] : []),
        goalOnValue({ id: "arrive", body: "spindle", of: "pin", axis: "turn", at: atMoment("end"),
          value: locked ? 11 / 256 : 255 / 256, spread: 0 }),
      ],
    }, (whole) => {
      const base = acceptStaged(layBase(whole));
      const begin = whole.schedule.seconds.indexOf(7 / 8);
      assert.ok(begin >= 0);
      const timed = locked ? whole : { ...whole, begin };
      // Resumed prefix ends at (245/256, 21/32) at 7/8 s. Reaching 255/256 at 1 s
      // with a free terminal rate still needs 2 * |10/256 - 21/256| / (1/8)^2 = 5.5.
      const curve: IAutoMovieStagedCurve = {
        kind: "scalar", width: 1, times: Float64Array.of(0, 7 / 8, 1),
        coefficients: locked ? Float64Array.of(0, 0, 0, 0, 0, 0, 3, -2)
          : Float64Array.of(0, 0, 3, -2, 245 / 256, 21 / 32, -3, 2),
      };
      const piece = { ...base.pieces[0]!, coordinates: [curve] };
      const movement: IMovement = {
        ...base, led: [], masses: [], pieces: [piece], locks: holdLocks(timed, [piece]),
        corrections: [{ ...piece, place: null, attitude: null }],
      };
      assert.equal(movement.locks!.length, locked ? 1 : 0);
      const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
      const limits = checked.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
      const last = limits.at(-1)!;
      assert.equal(last.remains.value, locked ? 1 : -1);
      assert.equal(last.certain, 0.5);
      assert.ok(last.interval.start >= 7 / 8);
      assert.equal(timing.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration").at(-1)!.certain, 0.5);
      if (!locked) {
        // Without a finished prefix at 7/8 s, that interior correction knot is free.
        const unresumed = acceptStaged(checkMovement(whole, movement, null, null));
        const unresumedLast = unresumed.checked.violations
          .filter(({ of }) => of.type === "limit" && of.field === "acceleration")
          .at(-1)!;
        assert.equal(unresumedLast.certain, 0);
      }
    });
  });

// One joint has two axes, the other one is named like an axis of the first.
// The printed limits may coincide but their coordinates remain independent.
for (const layer of ["correction", "addition"] as const)
  for (const [joint, reverse, scale, both] of [
    ["motor", false, 1, false],
    ["motor", true, 1, false],
    ["elsewhere", false, 1, false],
    ["elsewhere", true, 8, false],
    ["motor", false, 1, true],
    ["motor", true, 8, true],
  ] as const)
    test(`a ${layer} follows its own coordinate across display names (${joint}, reversed ${reverse})${both ? " with simultaneous limits" : ""}`, (): void => {
      const single: string = "motor.turn";
      const row = createRowRig("shaft", reverse ? [single, joint] : [joint, single], {
        speed: 2 * scale, acceleration: 5 * scale,
      });
      const rig: IAutoMovieRig = {
        ...row,
        joints: row.joints!.map((one) => {
          if (one.id === single) return one;
          assert.equal(one.motion.type, "axes");
          const turn = one.motion.axes[0]!;
          return { ...one, motion: { ...one.motion, axes: [
            turn, { ...turn, id: "tilt", direction: { x: 0, y: 1, z: 0 } },
          ] } };
        }),
      };
      const added: boolean = layer === "addition";
      withTimed({
        ...TRIAL_SETTING, id: "independent", end: atMoment("done"),
        bodies: [placeBody("shaft", rig, {}, true)],
        statements: [
          momentAt("start", 0), momentAt("done", 1),
          ...(added ? [addOver("offset", "shaft", single, spanOf(atMoment("start"), atMoment("done")),
            { type: "wave", period: 1, sines: [{ amplitude: scale, phase: 0 }] })] : []),
          ...(both && !added ? [
            momentAt("mark", 1 / 8),
            goalOnValue({
              id: "required", at: atMoment("mark"), body: "shaft", of: joint, axis: "turn",
              value: 11 * scale / 256, spread: 0,
            }),
          ] : []),
        ],
      }, (timed) => {
        const base = acceptStaged(layBase(timed));
        const curve: IAutoMovieStagedCurve = {
          kind: "scalar", width: 1, times: Float64Array.of(0, 1 / 8, 1),
          coefficients: Float64Array.from(
            added ? [0, 3, 0, 0, 3 / 8, 3, 0, 0] : [0, 0, 3, -2, 11 / 256, 21 / 32, 9 / 4, -2],
            (value) => scale * value,
          ),
        };
        const axes = timed.staging.bodies[0]!.rig.coordinates;
        const coordinate: number = axes.findIndex(({ of }) => of === single);
        assert.ok(coordinate >= 0);
        const piece = { ...base.pieces[0]!, coordinates: axes.map((_, i) => i === coordinate ? curve : null) };
        const movement: IMovement = {
          ...base, pieces: [piece], led: [], masses: [],
          corrections: added ? [] : [{ ...piece, place: null, attitude: null }],
          added: { ...base.added, parts: added ? [{ statement: 2, body: 0, coordinate, curve }] : [] },
        };
        const first = acceptStaged(checkMovement(timed, movement, null, null));
        if (both) {
          // Only one of the two axes has a mandatory intermediate pose or an
          // addition. Identical misses at the same second cannot tell them apart.
          const other = axes.findIndex(({ of, axis }) => of === joint && axis === "turn");
          assert.ok(other >= 0);
          const paired = { ...piece, coordinates: axes.map((_, i) => i === coordinate || i === other ? curve : null) };
          const pair: IMovement = {
            ...movement, pieces: [paired],
            corrections: added ? [] : [{ ...paired, place: null, attitude: null }],
          };
          const fresh = acceptStaged(checkMovement(timed, pair, null, null));
          const reused = acceptStaged(checkMovement(timed, pair, null, first));
          assert.deepEqual(reused.checked, fresh.checked);
          assert.deepEqual(reused.timing, fresh.timing);
          const misses = fresh.checked.answers.requirements.flatMap(({ violations }) => violations)
            .filter(({ of }) => of.type === "limit" && of.field === (added ? "speed" : "acceleration"));
          assert.deepEqual([...new Set(misses.map(({ reads }) => reads[0]!.coordinates[0]))], [coordinate, other].sort((a, b) => a - b));
          const below = fresh.timing;
          const retimed = below.violations.filter(({ of }) => of.type === "limit" && of.field === (added ? "speed" : "acceleration"));
          assert.deepEqual(stretchPhases(timed, retimed, TRIAL_SETTING.tolerance.time).map(({ bound }) => bound.least),
            [added ? 1.5 : Math.sqrt(5.5 / 5) / 8]);
          if (added) assert.ok(below.findings.length > 0);
          else assert.deepEqual(retimed.filter(({ certain }) => (certain ?? 0) > 0).map(({ certain }) => certain), [scale / 2]);
          return;
        }
        const { checked } = first;
        const measured = checked.violations.filter(({ of }) =>
          of.type === "limit" && of.field === (added ? "speed" : "acceleration"));
        assert.equal(Math.max(...measured.map(({ remains }) => remains.value)), scale);
        const below = first.timing;
        const retimed = below.violations.filter(({ of }) => of.type === "limit" && of.field === (added ? "speed" : "acceleration"));
        assert.deepEqual(stretchPhases(timed, retimed, TRIAL_SETTING.tolerance.time), []);
        if (added) assert.ok(below.findings.length > 0);
        else assert.equal(retimed.length, measured.length);
      });
    });
