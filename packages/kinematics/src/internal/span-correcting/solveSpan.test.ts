import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieDirections,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSpan,
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { placeFramesIn } from "../frame-moving/placeFramesIn";
import { readPose } from "../frame-moving/readPose";
import type { ILocked } from "../joint-keeping/ILocked";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { collectHeld } from "../leg-solving/collectHeld";
import { playMovement } from "../leg-solving/playMovement";
import { refuseMass } from "../mass-movement/refuseMass";
import { beginPose } from "../pose-solve/beginPose";
import { readState } from "../pose-solve/readState";
import { stateProblem } from "../pose-solve/stateProblem";
import { layBase } from "../root-carrying/layBase";
import { fitsMasses } from "../schedule-setting/fitsMasses";
import { nameSecond } from "../staging-opening/nameSecond";
import { poseTarget } from "../target-solving/poseTarget";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { keepRoot } from "../test/trial/keepRoot";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { wishFrame } from "../test/wishFrame";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanWork } from "./ISpanWork";
import { carryHeldPose } from "./carryHeldPose";
import { halveSpan } from "./halveSpan";
import { joinSpan } from "./joinSpan";
import { solveSpan } from "./solveSpan";
import { solvedPrefix } from "./solvedPrefix";

test.each([8, 16])("the held source skips %i independent roots and still returns the full current pose", (count) => {
  const rig = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "carried", end: atMoment("end"),
    bodies: Array.from({ length: count + 1 }, (_, i) => placeBody("b" + i, rig, { place: TRIAL_ORIGIN })),
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  });
  const { pieces } = acceptStaged(layBase(timed));
  const pose = acceptStaged(readPose({ ...timed, pieces, bodies: [0], second: 0, side: "right" }));
  const from = {
    second: 0, asked: [], parts: [],
    pose: { bodies: [{ ...pose.bodies[0]!, root: { ...TRIAL_ORIGIN, position: { x: 1, y: 0, z: 0 } } }] },
  };
  let reads = 0;
  const watched = pieces.map((one) => one.body === 0 ? one : {
    ...one, get place() { ++reads; return one.place; },
  });
  const current = acceptStaged(readPose({ ...timed, pieces: watched, bodies: timed.staging.bodies.keys(), second: 1, side: "left" }));
  const once = reads;
  assert.ok(once > 0);
  reads = 0;
  const actual = acceptStaged(carryHeldPose(timed, watched,
    [{ body: 0, root: true, coordinates: new Int32Array() }], from, 1));
  assert.equal(actual.bodies[0]!.root.position.x, 1);
  assert.deepEqual(actual.bodies.slice(1), current.bodies.slice(1));
  assert.equal(reads, once);
});

/** Replay the three solved knots through the production join and movement reader. */
function contactSplit(
  left: readonly [second: number, degrees: number, rate: number],
  split: number,
  right: readonly [second: number, degrees: number, rate: number],
  stopped: "stalled" | "rounds",
  rounds: number,
  hold: IAutoMovieDirections,
  retained?: number,
) {
  const start = left[0];
  const end = right[0];
  const during = spanOf(atMoment("begin"), atMoment("end"));
  const reader: IAutoMovieStaging["statements"] = retained === undefined ? [] : [
    momentAt("anchor", retained),
    {
      type: "goal", id: "return", when: { type: "moment", at: atMoment("end") },
      aim: {
        type: "frame", in: { type: "world" }, frame: onBody("lever", "tip"),
        hold: {
          x: { type: "open" }, y: { type: "open" }, z: { type: "kept", at: atMoment("anchor") },
          turnX: { type: "bounded", least: -90, most: 90 }, turnY: { type: "open" }, turnZ: { type: "open" },
        },
      },
    },
  ];
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "branch", end: atMoment("end"),
    bodies: [{
      ...placeBody("lever", drawChain("lever", [{ length: 1 }]), {}, true),
      ...(start > 0 && { exists: during }),
    }],
    statements: [
      momentAt("begin", start), momentAt("decision", split), momentAt("end", end),
      {
        type: "relation", id: "pin", meet: "frames",
        a: { type: "world" }, b: onBody("lever", "tip"),
        during, hold,
      },
      ...reader,
    ],
  });
  const below = acceptStaged(playMovement(timed, {
    ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
  }));
  const pin = timed.staging.statements.findIndex((one) => one.statement.id === "pin");
  const frames = timed.staging.statements[pin]!.frames.filter((frame) => frame.type === "fixed" && frame.body === 0);
  const interval = { start, end };
  const span: IAutoMovieResolvedSpan = {
    interval, violated: interval, worst: split, violations: new Int32Array(),
    seconds: Float64Array.of(start, end),
    statements: retained === undefined ? Int32Array.of(pin)
      : Int32Array.of(pin, timed.staging.statements.findIndex((one) => one.statement.id === "return")),
    unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
  };
  const at = (second: number, value: number, rate: number): ISolvedKnot => ({
    second, asked: [], parts: [],
    pose: { bodies: [{
      body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(value), rates: Float64Array.of(rate),
      velocity: { linear: TRIAL_ORIGIN.position, angular: TRIAL_ORIGIN.position },
    }] },
  });
  const failed = at(split, 0, 0);
  const middle: ISolvedKnot = {
    ...failed, asked: [{ statements: span.statements, unknowns: span.unknowns, after: new Int32Array() }],
    parts: [{
      stopped, rounds, pose: failed.pose, eased: false, limits: [],
      answers: [{ statement: pin, part: "z", pair: -1, outcome: {
        type: "undecided", reason: "The search ended with the tip outside the pin.",
        termination: stopped === "rounds" ? "exhausted" : "stalled",
      } }],
    }],
  };
  const knots = [at(...left), middle, at(...right)];
  const prior: ISpanWork = {
    ...joinSpan(timed, span, below.pieces, knots, below), span,
    between: [split], knots, halved: [interval], under: [],
  };
  const sample = (work: ISpanWork) => {
    const { pieces } = acceptStaged(playMovement(timed, { ...below, corrections: work.corrections }));
    return (second: number, side: "left" | "right") =>
      acceptStaged(readPose({ ...timed, pieces, bodies: [0], second, side }));
  };
  return { timed, below, frames, span, middle, knots, prior, sample, at };
}

test("the stalled walking knee transition at 0.853304 s does not force a 10303.954 degree/s peak", () => {
  // Seed 307, person-1 RightLowerLeg.flexion, join 21, movement 58.
  // Use the recorded endpoints and tangents, with a simple hold that
  // accepts the bent branch and rejects the straight intermediate pose.
  const start = 0.8452697709777172;
  const split = 0.8533042422128285;
  const end = 0.8616173235731303;
  const peak = 0.8575909016911278;
  const a = 36.43061248016268;
  const u = 881.692050658185;
  const b = 57.66213255436221;
  const v = 386.61871674318746;
  const { timed, below, prior, sample, frames } = contactSplit([start, a, u], split, [end, b, v], "stalled", 19, {
    x: { type: "held", value: 0 }, y: { type: "open" }, z: { type: "bounded", least: 0.5 },
    turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" },
  });
  const original = sample(prior);
  for (const side of ["left", "right"] as const) {
    const failed = original(split, side).bodies[0]!;
    near(failed.values[0]!, 0, 1e-9, "stalled knee");
    near(failed.rates![0]!, 0, 1e-8, "stalled tangent");
    const high = original(peak, side).bodies[0]!;
    near(high.values[0]!, 29.7705213991576, 1e-9, "recorded flexion at the peak");
    near(high.rates![0]!, 10303.953988710446, 1e-8, "recorded peak");
  }
  const fixed = acceptStaged(solveSpan(timed, below, prior, []));
  assert.deepEqual(fixed.unjoined, [split]);
  assert.deepEqual(fixed.knots.map(({ second }) => second), [start, end]);
  const read = sample(fixed);
  // In Bernstein form the derivative is a convex combination of these
  // three speeds. Positive coefficients exclude a reversal anywhere.
  const h = end - start;
  const middleRate = 3 * (b - a) / h - u - v;
  assert.ok(Math.min(u, middleRate, v) > 0);
  for (const second of [end, peak, split, start, peak]) {
    const t = (second - start) / h;
    const s = 1 - t;
    const value = s * s * s * a + 3 * s * s * t * (a + h * u / 3) +
      3 * s * t * t * (b - h * v / 3) + t * t * t * b;
    const rate = s * s * u + 2 * s * t * middleRate + t * t * v;
    for (const side of ["right", "left"] as const) {
      if ((second === end && side === "right") || (second === start && side === "left")) continue;
      const pose = read(second, side);
      near(pose.bodies[0]!.values[0]!, value, 1e-9, "flexion between the two settled poses");
      near(pose.bodies[0]!.rates![0]!, rate, 1e-8, "rate between the two settled poses");
      const tip = acceptStaged(placeFramesIn({ ...timed, pose, frames, relations: [] }))[0]!.at.position;
      assert.ok(tip.z >= 0.5);
    }
  }
});

test("a generated reversal leading into a stalled hold gives way with the failed split", () => {
  // The two earlier settled samples of join 21 are available to six decimal places.
  const start = 0.829201;
  const lead = 0.837235;
  const dip = 0.8452697709777172;
  const split = 0.8533042422128285;
  const end = 0.8616173235731303;
  const peak = 0.8575909016911278;
  const { timed, below, frames, span, knots, middle, prior, sample, at } = contactSplit(
    [start, 33.986953, 749.538714], split, [end, 57.66213255436221, 386.61871674318746], "stalled", 19, {
      x: { type: "held", value: 0 }, y: { type: "open" }, z: { type: "bounded", least: 0.5 },
      turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" },
    },
  );
  const before = at(lead, 40.384966, 825.442862);
  const reversal = at(dip, 36.43061248016268, 881.692050658185);
  const all = [knots[0]!, before, reversal, middle, knots[2]!];
  const request = { ...span, seconds: Float64Array.of(start, lead, end) };
  const work: ISpanWork = {
    ...prior, ...joinSpan(timed, request, below.pieces, all, below),
    span: request, between: [dip, split], knots: all,
  };
  const original = sample(work);
  const from = original(lead, "right").bodies[0]!;
  const to = original(dip, "left").bodies[0]!;
  near(from.values[0]! - to.values[0]!, 3.95435351983732, 1e-9, "the recorded reversal");
  assert.ok(from.rates![0]! > 0 && to.rates![0]! > 0);
  near(original(peak, "left").bodies[0]!.rates![0]!, 10303.953988710446, 1e-8, "the following peak");
  const fixed = acceptStaged(solveSpan(timed, below, work, []));
  assert.deepEqual(fixed.unjoined, [dip, split]);
  assert.deepEqual(fixed.knots, [all[0], before, all[4]]);
  const read = sample(fixed);
  // Positive Bernstein coefficients bound both emitted derivatives across the join.
  for (const [a, b] of [[all[0]!, before], [before, all[4]!]] as const) {
    const left = a.pose.bodies[0]!;
    const right = b.pose.bodies[0]!;
    const h = b.second - a.second;
    const u = left.rates![0]!;
    const v = right.rates![0]!;
    const w = 3 * (right.values[0]! - left.values[0]!) / h - u - v;
    assert.ok(Math.min(u, w, v) > 0);
    for (const second of [a.second, (a.second + b.second) / 2, dip, split, peak, b.second]) {
      if (second < a.second || second > b.second) continue;
      const t = (second - a.second) / h;
      const s = 1 - t;
      for (const side of ["left", "right"] as const) {
        if ((second === start && side === "left") || (second === end && side === "right")) continue;
        const pose = read(second, side);
        near(pose.bodies[0]!.rates![0]!, s * s * u + 2 * s * t * w + t * t * v, 1e-8, "joined rate");
        const tip = acceptStaged(placeFramesIn({ ...timed, pose, frames, relations: [] }))[0]!.at.position;
        assert.ok(tip.z >= 0.5);
      }
    }
  }
  const required = acceptStaged(solveSpan(timed, below, {
    ...work, span: { ...span, seconds: Float64Array.of(start, lead, dip, end) }, between: [split],
  }, []));
  assert.equal(required.knots[2], reversal);
  const cut = { ...reversal, before: reversal.pose };
  const broken = acceptStaged(solveSpan(timed, below, {
    ...work, knots: [all[0]!, before, cut, middle, all[4]!],
  }, []));
  assert.equal(broken.knots[2], cut);
});

test("a later subdivision can expose the reversal beside an already rejected split", () => {
  // Seed 307, joins 19–21. The first join tries the straight pose before
  // the two nearby settled poses on either side of it are available.
  const start = 0.829201;
  const lead = 0.837235;
  const dip = 0.8452697709777172;
  const split = 0.8533042422128285;
  const right = 0.8616173235731303;
  const end = 0.8782434862937336;
  const { timed, below, frames, knots, middle, prior, sample, at } = contactSplit(
    [start, 33.986953, 749.538714], split, [end, 60.68554197066111, 17.323928492603407], "stalled", 17, {
      x: { type: "held", value: 0 }, y: { type: "open" }, z: { type: "bounded", least: 0.5 },
      turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" },
    },
  );
  let calls = 0;
  const measured: ITimed = { ...timed, passes: { ...timed.passes, solvePose: (unit, props) => {
    ++calls;
    return timed.passes.solvePose(unit, props);
  } } };
  const first = acceptStaged(solveSpan(measured, below, prior, []));
  assert.deepEqual(first.unjoined, [split]);
  assert.deepEqual(first.knots, [knots[0], knots[2]]);
  const before = at(lead, 40.384966, 825.442862);
  const pose = at(dip, 36.43061248016268, 881.692050658185).pose;
  const reversal: ISolvedKnot = {
    second: dip, pose, asked: middle.asked,
    parts: [{
      ...middle.parts[0]!, pose, rounds: 6, stopped: "settled",
      answers: [{ ...middle.parts[0]!.answers[0]!, outcome: {
        type: "met", remains: { value: 0, unit: "m" }, by: "samples",
      } }],
    }],
  };
  const after = at(right, 57.66213255436221, 386.61871674318746);
  const later = at(0.869930404933432, 59.981515, 163.564082);
  const next: ISpanWork = {
    ...first, between: [lead, dip, split, right, later.second],
    knots: [knots[0]!, before, reversal, after, later, knots[2]!],
  };
  // The same settled reversal without evidence of a missed fold stands.
  const control = acceptStaged(solveSpan(measured, below, { ...next, failedFolds: undefined }, []));
  assert.equal(control.knots[2], reversal);
  const fixed = acceptStaged(solveSpan(measured, below, next, []));
  assert.deepEqual(fixed.unjoined, [dip, split]);
  assert.deepEqual(fixed.knots, [knots[0], before, after, later, knots[2]]);
  assert.equal(fixed.failedFolds, undefined);
  assert.equal(calls, 0);
  const read = sample(fixed);
  const u = 825.442862;
  const v = 386.61871674318746;
  const w = 3 * (57.66213255436221 - 40.384966) / (right - lead) - u - v;
  assert.ok(Math.min(u, w, v) > 0);
  for (const second of [dip, split, 0.8575909016911278]) {
    const t = (second - lead) / (right - lead);
    const s = 1 - t;
    for (const side of ["right", "left"] as const) {
      const placed = read(second, side);
      near(placed.bodies[0]!.rates![0]!, s * s * u + 2 * s * t * w + t * t * v, 1e-8, "refined rate");
      const tip = acceptStaged(placeFramesIn({ ...timed, pose: placed, frames, relations: [] }))[0]!.at.position;
      assert.ok(tip.z >= 0.5);
    }
  }
});

test.each(["stalled", "rounds"] as const)("an unresolved contact split stays off the joined curve after %s", (stopped) => {
  const split = 1 / 120;
  const end = 2 * split;
  const { timed, below, frames, span, middle, knots, prior, sample } = contactSplit(
    [0, 60, 0], split, [end, 60, 0], stopped, 17, {
      x: { type: "held", value: 0 }, y: { type: "held", value: 0.5 },
      z: { type: "held", value: Math.sqrt(3) / 2 },
      turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" },
    },
  );
  // A cubic between stationary endpoints peaks at 3/2 of the mean speed.
  const peak = sample(prior)(1.5 * split, "right").bodies[0]!.rates![0]!;
  near(peak, 10800, 1e-8, "speed forced by the unresolved split");
  let calls = 0;
  const measured: ITimed = { ...timed, passes: { ...timed.passes, solvePose: (unit, props) => {
    ++calls;
    return timed.passes.solvePose(unit, props);
  } } };
  const fixed = acceptStaged(solveSpan(measured, below, prior, []));
  assert.deepEqual(fixed.unjoined, [split]);
  assert.deepEqual(fixed.knots, [knots[0], knots[2]]);
  assert.deepEqual(fixed.findings, []);
  const read = sample(fixed);
  for (const second of [1.5 * split, 0.5 * split, split, 1.5 * split])
    for (const side of ["right", "left"] as const) {
      const pose = read(second, side);
      const tip = acceptStaged(placeFramesIn({ ...timed, pose, frames, relations: [] }))[0]!.at.position;
      near(tip.y, 0.5, TRIAL_SETTING.tolerance.distance, "held height");
      near(tip.z, Math.sqrt(3) / 2, TRIAL_SETTING.tolerance.distance, "held depth");
      near(pose.bodies[0]!.rates![0]!, 0, 1e-10, "held rate");
    }
  const repeated = acceptStaged(solveSpan(measured, below, fixed, []));
  assert.deepEqual(repeated.corrections, fixed.corrections);
  assert.equal(calls, 0);
  // Neither an authored second nor a velocity break may disappear.
  const boundary = acceptStaged(solveSpan(measured, below, {
    ...prior, span: { ...span, seconds: Float64Array.of(0, split, end) }, between: [],
  }, []));
  assert.equal(boundary.knots[1], middle);
  const cut = { ...middle, before: middle.pose };
  const event = acceptStaged(solveSpan(measured, below, {
    ...prior, knots: [knots[0]!, cut, knots[2]!],
  }, []));
  assert.equal(event.knots[1], cut);
  assert.equal(event.knots[1]!.parts[0]!.stopped, stopped);
  // A different missed row cannot authorize dropping the pin.
  const part = middle.parts[0]!;
  const other = { ...middle, parts: [{ ...part, answers: [{ ...part.answers[0]!, statement: -1 }] }] };
  const unrelated = acceptStaged(solveSpan(measured, below, {
    ...prior, knots: [knots[0]!, other, knots[2]!],
  }, []));
  assert.equal(unrelated.knots[1], other);
  const decision = timed.staging.moments.findIndex(({ statement }) => statement?.path.at(-1) === "decision");
  assert.ok(decision >= 0);
  const dependent = { ...knots[2]!, kept: [{ moment: decision, pose: middle.pose }] };
  const readByAnother = acceptStaged(solveSpan(measured, below, {
    ...prior, knots: [knots[0]!, middle, dependent],
  }, []));
  assert.equal(readByAnother.knots[1], middle);
});

test.each([
  { fraction: 0.25, degrees: 50.625, preserve: true },
  { fraction: 0, degrees: 60, preserve: false },
])("a later goal reads the depth at fraction $fraction of the first gap", ({ fraction, degrees, preserve }) => {
  // A stationary 60° → 0° cubic passes 50.625° one quarter of the way through.
  // The closing goal reads that depth without prescribing a rotation.
  const split = 0.5;
  const anchor = fraction * split;
  const { timed, below, frames, prior, middle, sample } = contactSplit(
    [0, 60, 0], split, [1, degrees, 0], "stalled", 17, {
      x: { type: "held", value: 0 }, y: { type: "open" }, z: { type: "bounded", least: 0.5 },
      turnX: { type: "bounded", least: -90, most: 90 }, turnY: { type: "open" }, turnZ: { type: "open" },
    }, anchor,
  );
  const fixed = acceptStaged(solveSpan(timed, below, prior, []));
  const read = sample(fixed);
  const depth = (second: number, side: "left" | "right") =>
    acceptStaged(placeFramesIn({ ...timed, pose: read(second, side), frames, relations: [] }))[0]!.at.position.z;
  near(depth(anchor, "right"), depth(1, "left"), 1e-9, "retained depth");
  near(read(anchor, "right").bodies[0]!.values[0]!, degrees, 1e-9, "permitted turn");
  if (preserve) {
    assert.equal(fixed.knots[1], middle);
    assert.equal(fixed.knots[1]!.parts[0]!.answers[0]!.outcome.type, "undecided");
    near(read(split, "left").bodies[0]!.values[0]!, 0, 1e-9, "turn at the unresolved split");
  } else assert.deepEqual(fixed.unjoined, [split]);
});

test.each([
  // Level ends keep the joint at 60 degrees. Ends that turn down and back up take it to -15 degrees half way.
  { rate: 0, met: true },
  { rate: 300, met: false },
])("a former worst second that nothing names gets a pose only where the way misses it (met $met)", ({ rate, met }) => {
  const split = 0.5;
  const { timed, below, frames, span, knots, prior, sample } = contactSplit(
    [0, 60, -rate], split, [1, 60, rate], "stalled", 17, {
      x: { type: "held", value: 0 }, y: { type: "open" }, z: { type: "bounded", least: 0.5 },
      turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" },
    },
  );
  let searched = 0;
  const measured: ITimed = { ...timed, passes: { ...timed.passes, solvePose: (unit, props) => {
    if (props.rounds !== 0) ++searched;
    return timed.passes.solvePose(unit, props);
  } } };
  const fixed = acceptStaged(solveSpan(measured, below, {
    ...prior, span: { ...span, worst: 0, seconds: Float64Array.of(0, split, 1) },
    between: [], knots: [knots[0]!, knots[2]!], halved: [], under: [], findings: [], spared: [split],
  }, []));
  assert.deepEqual(fixed.omitted, met ? [split] : undefined);
  assert.deepEqual(fixed.knots.map(({ second }) => second), met ? [0, 1] : [0, split, 1]);
  assert.equal(searched > 0, !met);
  // A union can also name this former worst second as the instant of
  // a handover. Even the level interpolant must give it a solved knot.
  const cut = timed.staging.moments.findIndex(({ statement }) => statement?.path.at(-1) === "decision");
  assert.ok(cut >= 0);
  assert.equal(timed.schedule.seconds[cut], split);
  for (const at of [split, split + Number.EPSILON]) {
    const handed = acceptStaged(solveSpan({ ...timed, cut }, below, {
      ...prior, span: { ...span, worst: 0, seconds: Float64Array.of(0, at, 1) },
      between: [], knots: [knots[0]!, knots[2]!], halved: [], under: [], findings: [], spared: [at],
    }, []));
    assert.deepEqual(handed.omitted ?? [], []);
    assert.deepEqual(handed.knots.map(({ second }) => second), [0, at, 1]);
  }
  const pose = sample(fixed)(split, "right");
  const tip = acceptStaged(placeFramesIn({ ...timed, pose, frames, relations: [] }))[0]!.at.position;
  assert.ok(tip.z >= 0.5 - TRIAL_SETTING.tolerance.distance, String(tip.z));
});

test("a continuing hold cannot carry a root offset into a declared base", (): void => {
  const arm: IAutoMovieRig = drawChain("arm", [{ length: 1 }]);
  const block: IAutoMovieRig = createBlockRig({ id: "block", mass: 1, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [] });
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "hold", end: atMoment("end"),
    bodies: [placeBody("arm", arm), placeBody("block", block)],
    statements: [
      momentAt("begin", 0), momentAt("seated", 1), momentAt("end", 2),
      baseOf("seat", "arm", spanOf(atMoment("seated")), [], {
        root: { keys: [{ at: atMoment("seated"), place: TRIAL_ORIGIN }] },
      }),
      { type: "relation", id: "stay", a: onBody("arm"), b: onBody("block"), meet: "frames",
        lead: 0.5, during: spanOf(atMoment("begin")) },
      goalOnPlace("away", atMoment("begin"), onBody("arm"), { x: 0.25, y: 0, z: 0 }),
      goalOnPlace("turn", atMoment("seated"), onBody("arm", "tip"), { x: 0, y: Math.sqrt(3) / 2, z: 0.5 }),
    ],
  });
  const below: IMovement = acceptStaged(playMovement(timed, {
    ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
  }));
  const interval = { start: 0, end: 2 };
  const work: ISpanWork = acceptStaged(solveSpan(timed, below, {
    span: {
      interval, violated: { start: 0, end: 1 }, violations: new Int32Array(), worst: 0,
      seconds: Float64Array.of(0, 1),
      statements: Int32Array.from(["stay", "away", "turn"], (id) =>
        timed.staging.statements.findIndex(({ statement }) => statement.id === id)),
      unknowns: [
        { body: 0, root: true, coordinates: Int32Array.of(0) },
        { body: 1, root: true, coordinates: new Int32Array() },
      ],
    },
    between: [], knots: [], corrections: [], findings: [], swings: [], halved: [], under: null,
  }, []));
  const [away, seated] = work.knots;
  for (const one of away!.pose.bodies)
    near(one.root.position.x, 0.25, TRIAL_SETTING.tolerance.distance, "shared place before the base");
  assert.deepEqual(seated!.asked.flatMap(({ unknowns }) => unknowns.filter(({ body }) => body === 0)),
    [{ body: 0, root: false, coordinates: Int32Array.of(0) }]);
  for (const one of seated!.pose.bodies)
    near(one.root.position.x, 0, TRIAL_SETTING.tolerance.distance, "both frames return to the stated root");
  near(seated!.pose.bodies[0]!.values[0]!, 30, TRIAL_SETTING.tolerance.angle, "the hinge remains free");
});

function makeFixture(extra: IAutoMovieStaging["statements"] = []): { readonly timed: ITimed; readonly movement: IMovement } {
  const rigA = createBlockRig({ id: "a", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const rigB = createBlockRig({ id: "b", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING,
    id: "solve-span-guard",
    end: atMoment("end"),
    bodies: [
      placeBody("a", rigA, { place: TRIAL_ORIGIN }),
      placeBody("b", rigB, { place: { ...TRIAL_ORIGIN, position: { x: 5, y: 0, z: 0 } } }),
    ],
    statements: [momentAt("begin", 0), momentAt("end", 2), ...extra],
  });
  const life = { start: 0, end: 2 };
  const pieces: readonly IAutoMovieResolvedPieces[] = [0, 1].map((body) => ({
    body,
    interval: life,
    holder: -1,
    place: standCurve("place", [body === 0 ? 0 : 5, 0, 0], life),
    attitude: standCurve("attitude", [0, 0, 0, 1], life),
    coordinates: [],
    still: new Float64Array(0),
  }));
  const movement: IMovement = {
    stated: pieces,
    pieces,
    added: {
      statements: [],
      seconds: timed.schedule.seconds,
      below: [],
      follows: [],
      pieces: [],
      parts: [],
      tolerances: [],
      frames: [],
      findings: [],
    },
    led: [],
    taken: [],
    corrections: [],
    runs: [],
    raised: [],
    moved: [],
    masses: [],
    outside: { bodies: [], influences: { forces: [], pushes: [] }, loads: [] },
    slips: [],
  };
  return { timed, movement };
}

function makeCachedWork(seconds: readonly number[], getterCounter: { reads: number }): ISpanWork {
  const span: IAutoMovieResolvedSpan = {
    interval: { start: 0, end: 2 },
    violated: { start: 0, end: 2 },
    violations: new Int32Array(0),
    statements: new Int32Array(0),
    worst: 1,
    seconds: Float64Array.from(seconds),
    unknowns: [{ body: 0, root: true, coordinates: new Int32Array(0) }],
  };
  const knots: ISolvedKnot[] = seconds.map((t) => {
    const knot: ISolvedKnot = {
      second: t,
      pose: {
        bodies: [
          {
            body: 0,
            root: TRIAL_ORIGIN,
            values: new Float64Array(0),
            velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
            rates: new Float64Array(0),
          },
        ],
      },
      asked: [],
      parts: [],
    };
    Object.defineProperty(knot, "second", {
      enumerable: true,
      get: () => {
        ++getterCounter.reads;
        return t;
      },
    });
    return knot;
  });
  return {
    span,
    between: [],
    knots,
    corrections: [],
    swings: [],
    findings: [],
    halved: [],
    under: [],
  };
}

describe("solveSpan knot-reuse and O(N) lookup guards", (): void => {
  test("a first split of a free root joins only the new knots and a changed rate invalidates the guide", () => {
    const { timed, movement } = makeFixture();
    for (const size of [2, 4]) {
      const seconds = Array.from({ length: size + 1 }, (_, index) => 2 * index / size);
      const prior = acceptStaged(solveSpan(timed, movement, makeCachedWork(seconds, { reads: 0 }), []));
      const between = seconds.slice(1).map((second) => second - 1 / size);
      const run = (work: ISpanWork, guide?: ISpanWork) => {
        const joins: number[][] = [];
        const measured: ITimed = { ...timed, passes: {
          ...timed.passes,
          joinPoses: (input) => {
            joins.push(input.knots.map(({ second }) => second));
            return timed.passes.joinPoses(input);
          },
        } };
        const value = acceptStaged(solveSpan(measured, movement, { ...work, between }, [], undefined, guide));
        return { joins, value };
      };
      const all = [...seconds, ...between].sort((a, b) => a - b);
      const cold = run(prior);
      const warm = run(prior, prior);
      assert.deepEqual(cold.joins, [seconds, all]);
      assert.deepEqual(warm.joins, [all]);
      assert.deepEqual(warm.value, cold.value);
      const changed = {
        ...prior,
        knots: prior.knots.map((knot, index) => index !== 1 ? knot : {
          ...knot,
          before: { bodies: knot.pose.bodies.map((body) => ({
            ...body,
            velocity: { linear: { x: 0.125, y: 0, z: 0 }, angular: TRIAL_ORIGIN.position },
          })) },
        }),
      };
      const fresh = run(changed);
      assert.deepEqual(fresh.joins, [seconds, all]);
      assert.deepEqual(run(changed, prior), fresh);
      assert.notDeepEqual(fresh.value.corrections, warm.value.corrections);
    }
  });
  // At 101 and 102 degrees the outer pad is respectively inside and outside
  // the wall. One degree is within the staging's joint tolerance.
  for (const [gap, nearStop, farStop, freeAngle, stoppedAngle, label] of [
    [0.001, 1.201, -0.201, 120, 0, "a folded clearance target checks its opening at a gap of 0.001 m"],
    [0.00025, 1.20025, -0.20025, 120, 0, "a folded clearance target checks its opening at a gap of 0.00025 m"],
    [0.00025, 1.20025, -0.20025, 102, 101, "a joint-sized change in the opening can cross the obstacle"],
    // The sampled opening matches the folded pose but there is no solved
    // opening to certify a restart. Compare with an independent cold request.
    [0.00025, 1.20025, -0.20025, 180, null, "a missing solved opening cannot inherit a certified fold"],
  ] as const) test(label, (): void => {
    const rig = createReachRig("arm", ["y", "y"], 1, 0);
    const arm: IAutoMovieRig = {
      ...rig,
      links: rig.links.map((link, index) => index === 0 ? link : {
        ...link,
        solids: [{
          kind: "sphere", id: `pad${index}`, material: "steel", radius: 0.1,
          transform: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 1 } },
        }],
      }),
      joints: rig.joints!.map((joint, index) => index === 0 ? joint : {
        ...joint, motion: { type: "axes", axes: [{
          id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 },
          range: { least: 0, most: 180 }, rest: 0,
        }] },
      }),
    };
    const box = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [] });
    const stop = (id: string, x: number, z: number) => placeBody(id, box, {
      place: { ...TRIAL_ORIGIN, position: { x, y: 0, z } },
    }, true);
    const goals: IAutoMovieStaging["statements"][number][] = [];
    for (const [i, body] of ["near", "far"].entries()) {
      const a = { bodies: ["arm"], only: [{ body: "arm", part: `h${i}Link` }] };
      const b = { bodies: [body] };
      goals.push({
        type: "meeting", id: `stop${i}`, a, b, during: spanOf(atMoment("begin")), law: { type: "solid", depth: 0 },
      }, {
        type: "goal", id: `touch${i}`, when: { type: "moment", at: atMoment("end") },
        approach: { from: atMoment("begin") },
        by: ["h0", "h1"].slice(0, i + 1).map((of) => ({ body: "arm", of, axis: "turn" })),
        aim: { type: "measure", measure: { type: "clearance", a, b }, within: { most: 0 }, tolerance: 0.005 },
      });
    }
    // Name the wall even when the pad is far away at both ends. Only the
    // approach between them can distinguish the two openings.
    if (gap === 0.00025) goals.push({
      type: "goal", id: "clear", when: { type: "moment", at: atMoment("end") },
      by: ["h0", "h1"].map((of) => ({ body: "arm", of, axis: "turn" })),
      aim: {
        type: "measure",
        measure: {
          type: "clearance",
          a: { bodies: ["arm"], only: [{ body: "arm", part: "h1Link" }] },
          b: { bodies: ["wall"] },
        },
        within: { least: 0 }, tolerance: 0.005,
      },
    });
    // At 180 degrees both pads reach their stops. The outer pad passes
    // through the obstacle at a right angle if it starts fully extended.
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "fold", end: atMoment("end"),
      bodies: [placeBody("arm", arm, {}, true), stop("near", 0, nearStop), stop("far", 0, farStop), stop("wall", 1, 1)],
      statements: [
        momentAt("begin", 0), momentAt("end", 1), ...goals,
        { type: "meeting", id: "obstacle", during: spanOf(atMoment("begin")),
          a: { bodies: ["arm"], only: [{ body: "arm", part: "h1Link" }] },
          b: { bodies: ["wall"] }, law: { type: "solid", depth: 0 } },
      ],
    });
    const initial = acceptStaged(playMovement(timed, {
      ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
    }));
    const open = [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }];
    const statements = timed.staging.statements.flatMap(({ statement }, index) => statement.type === "goal" ? [index] : []);
    const from = (turn: number): ISolvedKnot => ({
      second: 0, asked: [], parts: [],
      pose: { bodies: [{
        body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0, turn), rates: Float64Array.of(0, 0),
        velocity: { linear: TRIAL_ORIGIN.position, angular: TRIAL_ORIGIN.position },
      }] },
    });
    const requests: Parameters<typeof timed.passes.solvePose>[1][] = [];
    const measured: ITimed = { ...timed, passes: {
      ...timed.passes, solvePose: (...args) => {
        requests.push(args[1]);
        return timed.passes.solvePose(...args);
      },
    } };
    const target = (turn: number | null) => acceptStaged(poseTarget(
      measured, initial, { second: 1, statements, open, roots: [] }, [], turn === null ? [] : [from(turn)], [],
    ))!;
    const clear = target(freeAngle);
    const blocked = target(stoppedAngle);
    const bends = [clear, blocked].map(({ knot }) => knot.pose.bodies[0]!.values[1]);
    const span: IAutoMovieResolvedSpan = {
      interval: { start: 0, end: 1 }, violated: { start: 1, end: 1 },
      violations: new Int32Array(0), statements: Int32Array.from(statements),
      worst: 1, seconds: Float64Array.of(0, 1), unknowns: open,
    };
    const pieces = initial.pieces.map((one) => one.body === 0
      ? { ...one, still: clear.knot.pose.bodies[0]!.values }
      : one);
    const counts: number[] = [];
    const order = (knot: ISolvedKnot) => knot.parts.flatMap(({ answers }) =>
      answers.map(({ statement, outcome }) => [statement, outcome.type]));
    const readings = [];
    // Supplying the source independently distinguishes a missed dependency
    // from a fresh solve that still starts at the previous fold.
    const supplied = {
      ...clear,
      knot: { ...clear.knot, kept: [{ moment: timed.schedule.seconds.indexOf(0), pose: from(freeAngle).pose }] },
    };
    for (const target of gap === 0.001 ? [clear] : [clear, supplied]) for (const turn of [freeAngle, stoppedAngle]) {
      let solves: number = 0;
      const replay = acceptStaged(solveSpan({
        ...timed, passes: { ...timed.passes, solvePose: (...args) => {
          ++solves;
          return timed.passes.solvePose(...args);
        } },
      }, { ...initial, pieces }, {
        span: turn === null ? { ...span, seconds: Float64Array.of(1) } : span,
        between: [], knots: turn === null ? [] : [from(turn)], corrections: [], swings: [], findings: [], halved: [], under: [],
      }, [target]));
      assert.equal(replay.knots.length, turn === null ? 1 : 2);
      if (target === clear) counts.push(solves);
      const knot = replay.knots.at(-1)!;
      readings.push({ solves, bend: knot.pose.bodies[0]!.values[1], answers: order(knot) });
    }
    const seen = requests.map((props) => {
      const problem = stateProblem(props);
      const pose = beginPose(problem);
      const state = readState(problem, pose, undefined, true);
      const folded = readState(problem, {
        bodies: pose.bodies.map((one) => one.body === 0 ? { ...one, values: Float64Array.of(0, 180) } : one),
      });
      return {
        from: props.kept.map(({ pose: start }) => start.bodies[0]!.values[1]),
        direct: state.rows.flat().filter((row) => row.directUpper !== undefined).length,
        miss: Math.max(...folded.misses.map(({ most }) => most)),
        pairs: props.solids?.pairs.map(({ statement }) => statement === null
          ? null : props.staging.statements[statement]!.statement.id),
      };
    });
    const facts = JSON.stringify({ seen, bends, counts, readings, answers: [clear, blocked].map(({ knot }) =>
      knot.parts.map(({ rounds, answers }) => [rounds, answers.map(({ outcome }) => outcome.type)])) });
    // The strict projection step accepts 0.1 of the 5 mm distance tolerance.
    // A 1 mm gap misses that step, so neither unfinished target can be reused.
    assert.deepEqual(seen.map(({ from: opening }) => opening), [[freeAngle], stoppedAngle === null ? [] : [stoppedAngle]], facts);
    assert.ok(seen.every(({ direct }) => direct === 2), facts);
    if (gap === 0.00025) assert.ok(seen.every(({ pairs }) => pairs?.includes("obstacle")), facts);
    assert.ok(seen.every(({ miss }) => (miss <= 0.1) === (gap === 0.00025)), facts);
    if (gap === 0.001) assert.deepEqual({ bends, counts }, { bends: [0, 0], counts: [1, 1] }, facts);
    else {
      assert.deepEqual({ bends, counts }, { bends: [180, 0], counts: [0, 1] }, facts);
      const expected = [
        { solves: 0, bend: 180, answers: order(clear.knot) },
        { solves: 1, bend: 0, answers: order(blocked.knot) },
      ];
      assert.deepEqual(readings, [...expected, ...expected], facts);
    }
    if (stoppedAngle !== null) return;
    // Below this span the arm stands at its rest, so the second is solved again. Both pads already
    // touch at 180 degrees, so the solve begins there while the opening stands, and at the rest of 0
    // degrees once it is another one.
    const starts = [freeAngle, null].map((turn) => {
      const begun: (number | undefined)[] = [];
      const again = acceptStaged(solveSpan({
        ...timed, passes: { ...timed.passes, solvePose: (...args) => {
          begun.push(args[1].near.bodies.find(({ body }) => body === 0)!.values[1]);
          return timed.passes.solvePose(...args);
        } },
      }, initial, {
        span: turn === null ? { ...span, seconds: Float64Array.of(1) } : span,
        between: [], knots: turn === null ? [] : [from(turn)], corrections: [], swings: [], findings: [], halved: [], under: [],
      }, [clear]));
      return { begun, bend: again.knots.at(-1)!.pose.bodies[0]!.values[1] };
    });
    assert.deepEqual(starts, [{ begun: [180], bend: 180 }, { begun: [0], bend: 0 }], facts);
  });

  test("later splits keep a repaired joint path only through the same uninterrupted hold", (): void => {
    const open = { type: "open" } as const;
    for (const until of ["middle", "end"]) {
      const timed = timeStaging({
        ...TRIAL_SETTING, id: "guide", end: atMoment("end"),
        bodies: [placeBody("arm", createReachRig("arm", ["y"], 1, 0), {}, true)],
        statements: [
          momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
          {
            type: "relation", id: "plane", meet: "frames",
            a: { type: "world" }, b: onBody("arm", "tip"),
            during: spanOf(atMoment("begin"), atMoment(until)),
            hold: { x: open, y: { type: "held", value: 0 }, z: open, turnX: open, turnY: open, turnZ: open },
          },
        ],
      });
      const initial = acceptStaged(playMovement(timed, {
        ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
      }));
      const plane = timed.staging.statements.findIndex((one) => one.statement.id === "plane");
      const interval = { start: 0, end: 2 };
      const span: IAutoMovieResolvedSpan = {
        interval, violated: interval, violations: new Int32Array(0),
        statements: Int32Array.of(plane), worst: 1, seconds: Float64Array.of(0, 2),
        unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
      };
      const knots: ISolvedKnot[] = [0, 1, 2].map((second) => ({
        second, asked: [], parts: [],
        pose: { bodies: [{
          body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(second === 1 ? 20 : 0),
          rates: Float64Array.of(0), velocity: { linear: TRIAL_ORIGIN.position, angular: TRIAL_ORIGIN.position },
        }] },
      }));
      const prior = joinSpan(timed, span, initial.pieces, knots, initial);
      const limit = {
        of: { type: "limit", body: "arm", part: "h0", field: "range", limit: { value: 20, unit: "deg" } },
        statement: -1, bodies: Int32Array.of(0), interval, worst: 1, remains: { value: 2, unit: "deg" },
      } as const;
      const miss = {
        ...limit, statement: plane,
        of: { type: "statement", statement: timed.staging.statements[plane]!.address },
      } as const;
      for (const repair of [false, true]) {
        const first = halveSpan({
          span, ...prior, knots: [knots[0]!, knots[2]!], between: [], halved: [], under: [],
        }, [repair ? limit : miss], ["arm"]).work;
        const next = halveSpan({ ...first, knots }, [{ ...miss, worst: 0.5 }], ["arm"]).work;
        for (const same of [false, true]) {
          const result = acceptStaged(solveSpan(timed, initial, same ? next : { ...next, under: null }, []));
          assert.deepEqual(result.knots.map(({ second }) => second), [0, 0.5, 1, 2]);
          assert.equal(result.knots.filter((one) => !knots.includes(one)).length, same ? 1 : 4, "new solves");
          assert.deepEqual(result.findings, []);
          const middle: ISolvedKnot = result.knots[1]!;
          // Halfway up the zero-slope cubic from 0 to 20 the hinge is at 10 degrees.
          const expected: number = same && repair && until === "end" ? 10 : 0;
          near(middle.pose.bodies[0]!.values[0]!, expected, 1e-9, "interior reference");
          if (same) assert.equal(result.knots[2], knots[1]);
        }
      }
    }
  });

  test.each([[4, false], [8, false], [4, true], [8, true]] as const)(
    "%i adjacent fold excursions rejoin a planted chain without spending another split (kept %s)", (count, kept) => {
    const end = 3 * count;
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "bridges", end: atMoment("end"),
      bodies: [placeBody("leg", createReachRig("leg", ["x", "x", "x", "x"], 0.15, 0), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("end", end),
        {
          type: "relation", id: "plant", meet: "frames",
          a: { type: "world" }, b: onBody("leg", "tip"),
          during: spanOf(atMoment("begin"), atMoment("end")),
          hold: {
            z: { type: "held", value: 0.45 },
            ...(kept && { turnX: { type: "kept" as const, at: atMoment("begin") } }),
          },
        },
      ],
    });
    const below = acceptStaged(playMovement(timed, {
      ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
    }));
    const plant = timed.staging.statements.findIndex((one) => one.statement.id === "plant");
    const frames = timed.staging.statements[plant]!.frames.filter((frame) => frame.type === "fixed" && frame.body === 0);
    const interval = { start: 0, end };
    const span: IAutoMovieResolvedSpan = {
      interval, violated: interval, violations: new Int32Array(0), statements: Int32Array.of(plant),
      worst: 0.5, seconds: Float64Array.from({ length: count + 1 }, (_, i) => 3 * i),
      unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1, 2, 3) }],
    };
    // Both folds sum to zero turn and put the tip 0.45 m ahead. The
    // interpolant between them misses although the two interior poses agree.
    const knots: ISolvedKnot[] = Array.from({ length: end + 1 }, (_, second) => ({
      second, asked: [], parts: [],
      pose: { bodies: [{
        body: 0, root: TRIAL_ORIGIN,
        values: second % 3 === 0 ? Float64Array.of(0, 60, -120, 60) : Float64Array.of(-60, 120, -60, 0),
        rates: new Float64Array(4), velocity: { linear: TRIAL_ORIGIN.position, angular: TRIAL_ORIGIN.position },
      }] },
    }));
    if (kept)
      for (let i = 1; i < end; ++i)
        if (i % 3) knots[i] = {
          ...knots[i]!,
          kept: [{ moment: timed.schedule.seconds.indexOf(0), pose: knots[0]!.pose }],
        };
    const prior = joinSpan(timed, span, below.pieces, knots, below);
    const between = knots.map(({ second }) => second).filter((second) => second % 3 !== 0);
    const work: ISpanWork = { ...prior, span, knots, between, halved: [interval, interval, interval], under: [] };
    const sample = ({ corrections }: ISpanWork) => {
      const { pieces } = acceptStaged(playMovement(timed, { ...below, corrections }));
      return (second: number) => {
        const pose = acceptStaged(readPose({ ...timed, pieces, bodies: [0], second, side: "right" }));
        return acceptStaged(placeFramesIn({ ...timed, pose, frames, relations: [] }))[0]!.at.position.z;
      };
    };
    const before = sample(work);
    const misses = knots.slice(0, -1).flatMap(({ second }) => {
      const worst = second + 0.5;
      const value = before(worst) - 0.45;
      return Math.abs(value) < TRIAL_SETTING.tolerance.distance ? [] : [{
        of: { type: "statement" as const, statement: timed.staging.statements[plant]!.address },
        statement: plant, bodies: Int32Array.of(0),
        interval: { start: second, end: second + 1 }, worst, remains: { value, unit: "m" as const },
      }];
    });
    assert.equal(misses.length, 2 * count);
    let calls = 0;
    const measured: ITimed = { ...timed, passes: { ...timed.passes, solvePose: (unit, props) => {
      ++calls;
      return timed.passes.solvePose(unit, props);
    } } };
    const next = halveSpan(work, misses, ["leg"]).work;
    const repaired = acceptStaged(solveSpan(measured, below, next, []));
    assert.deepEqual(repaired.between, between);
    assert.deepEqual(repaired.halved, work.halved);
    for (const i of span.seconds) assert.equal(repaired.knots[i], knots[i]);
    const solves = calls;
    const after = sample(repaired);
    for (const { worst } of misses) near(after(worst), 0.45, 1e-12, "planted through both edges");
    assert.equal(calls, solves);
    assert.ok(calls <= 2 * count, String(calls));
    assert.equal(halveSpan(repaired, misses, ["leg"]).work, repaired);
  });

  for (const [change, label] of [
    ["none", "a fixed tip stays planted between different folds of one uninterrupted contact"],
    ["border", "a change of contact at a solved knot keeps the folds on their own side"],
    ["inside", "a change of contact inside an original piece excludes the earlier correction"],
    ["gap", "a gap without contact excludes the earlier correction even at solved boundaries"],
  ] as const) test(label, (): void => {
    const switches = change !== "none";
    const open = { type: "open" } as const;
    const length: number = 0.15;
    const end: number = switches ? 4 : 2;
    const contact = {
      type: "relation", id: "plant", meet: "frames",
      a: { type: "world" }, b: onBody("leg", "tip"),
      during: spanOf(atMoment("begin"), atMoment(switches ? "transfer" : "end")),
      hold: {
        x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 2 * length },
        turnX: open, turnY: open, turnZ: open,
      },
    } as const;
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "folds", end: atMoment("end"),
      bodies: [placeBody("leg", createReachRig("leg", ["x", "x", "x"], length, 0), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("end", end), contact,
        // The next contact takes the tip at the same place, but keeps its tilt too.
        ...(change === "gap" ? [momentAt("resume", 3)] : []),
        ...(switches ? [momentAt("transfer", 2), {
          ...contact, id: "steady", during: spanOf(atMoment(change === "gap" ? "resume" : "transfer")),
          hold: { ...contact.hold, turnX: { type: "held" as const, value: -60 } },
        }] : []),
      ],
    });
    const below = acceptStaged(playMovement(timed, {
      ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
    }));
    const plant = timed.staging.statements.findIndex((one) => one.statement.id === "plant");
    const frames = timed.staging.statements[plant]!.frames.filter((frame) => frame.type === "fixed" && frame.body === 0);
    const interval = { start: 0, end };
    const contacts = timed.staging.statements.flatMap(({ statement }, i) => statement.type === "relation" ? [i] : []);
    const original = change === "inside" ? [0, 4] : change === "gap" ? [0, 2, 3, 4] : switches ? [0, 2, 4] : [0, 2];
    const span: IAutoMovieResolvedSpan = {
      interval, violated: interval, violations: new Int32Array(0), statements: Int32Array.from(contacts),
      worst: 1, seconds: Float64Array.from(original),
      unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1, 2) }],
    };
    // Each pose has the same three link directions, in a different order.
    // Both knees bend the same way. The middle pose is an earlier split.
    const splits = change === "inside" ? [1, 2] : [1];
    const knots: ISolvedKnot[] = [...original, ...splits].sort((a, b) => a - b).map((second) => ({
      second, asked: [], parts: [],
      pose: { bodies: [{
        body: 0, root: TRIAL_ORIGIN,
        values: second === 1 ? Float64Array.of(-60, 120, -60) : Float64Array.of(0, 60, -120),
        rates: new Float64Array(3), velocity: { linear: TRIAL_ORIGIN.position, angular: TRIAL_ORIGIN.position },
      }] },
    }));
    const prior = joinSpan(timed, span, below.pieces, knots, below);
    const results = [];
    if (change === "none") {
      // The same fixed tip can also be reached without folding away
      // from the end poses and back. Both gaps must actually miss.
      const { pieces } = acceptStaged(playMovement(timed, { ...below, corrections: prior.corrections }));
      const misses = [0.5, 1.5].map((worst) => {
        const pose = acceptStaged(readPose({ ...timed, pieces, bodies: [0], second: worst, side: "right" }));
        const tip = acceptStaged(placeFramesIn({ ...timed, pose, frames, relations: [] }))[0]!.at.position;
        const value = tip.z - 2 * length;
        assert.ok(Math.abs(value) > TRIAL_SETTING.tolerance.distance);
        return {
          of: { type: "statement" as const, statement: timed.staging.statements[plant]!.address },
          statement: plant, bodies: Int32Array.of(0),
          interval: { start: worst - 0.5, end: worst + 0.5 }, worst, remains: { value, unit: "m" as const },
        };
      });
      const work: ISpanWork = { ...prior, span, knots, between: splits, halved: [{ start: 0, end: 2 }], under: [] };
      const retry = (count: number) => acceptStaged(solveSpan(timed, below,
        halveSpan(work, misses.slice(0, count), ["leg"]).work, []));
      assert.equal(retry(1).knots.find(({ second }) => second === 1), knots[1]);
      const repaired = retry(2);
      assert.equal(repaired.knots[0], knots[0]);
      assert.equal(repaired.knots.at(-1), knots[2]);
      for (const knot of repaired.knots)
        assert.deepEqual(knot.pose.bodies[0]!.values, knots[0]!.pose.bodies[0]!.values, `continuous hold at ${knot.second}`);

      // A lower layer can already contain the excursion. None of its
      // interior poses is a key of this hold. Split both gaps at once.
      const folded = acceptStaged(playMovement(timed, { ...below, corrections: prior.corrections }));
      const ends = [knots[0]!, knots[2]!];
      const batch = acceptStaged(solveSpan(timed, folded, {
        ...joinSpan(timed, span, folded.pieces, ends, folded),
        span, knots: ends, under: prior.corrections,
        between: [0.5, 1, 1.5], halved: [interval, interval],
      }, []));
      for (const knot of batch.knots)
        assert.deepEqual(knot.pose.bodies[0]!.values, ends[0]!.pose.bodies[0]!.values, `planted through the batch at ${knot.second}`);
      const joined = acceptStaged(playMovement(timed, {
        ...folded, corrections: [...folded.corrections, ...batch.corrections],
      }));
      for (const second of [0.25, 0.75, 1.25, 1.75]) {
        const pose = acceptStaged(readPose({ ...timed, pieces: joined.pieces, bodies: [0], second, side: "right" }));
        const point = acceptStaged(placeFramesIn({ ...timed, pose, frames, relations: [] }))[0]!.at.position;
        assert.ok(Math.hypot(point.x, point.y, point.z - 2 * length) < 1e-12, JSON.stringify({ second, point }));
      }
    }
    for (const jointLimited of [false, true]) {
      let work: ISpanWork = { ...prior, span, knots, between: splits, halved: [{ start: 0, end: 2 }], under: [], jointLimited };
      if (change === "inside" || change === "gap") {
        const result = acceptStaged(solveSpan(timed, below, { ...work, between: [0.5, ...splits] }, []));
        const half = result.knots.find(({ second }) => second === 0.5)!;
        assert.deepEqual(half.pose.bodies[0]!.values, knots[0]!.pose.bodies[0]!.values);
        continue;
      }
      for (const count of [4, 8]) {
        const times = Array.from({ length: end * count / 2 + 1 }, (_, i) => 2 * i / count);
        const between = times.filter((second) => !span.seconds.includes(second));
        work = acceptStaged(solveSpan(timed, below, { ...work, between }, []));
        assert.deepEqual(work.knots.map(({ second }) => second), times);
        for (const knot of knots) assert.equal(work.knots.find((one) => one.second === knot.second), knot);
        assert.deepEqual(work.findings, []);
      }
      const { pieces } = acceptStaged(playMovement(timed, { ...below, corrections: work.corrections }));
      const gaps = Array.from({ length: end * 32 + 1 }, (_, i) => {
        const second = i / 32;
        const pose = acceptStaged(readPose({ ...timed, pieces, bodies: [0], second, side: second === end ? "left" : "right" }));
        if (second > 2) near(pose.bodies[0]!.values.reduce((sum, q) => sum + q, 0), -60, 1e-8, "new contact tilt");
        for (const [index, value] of pose.bodies[0]!.values.entries()) {
          const { least, most } = timed.staging.bodies[0]!.rig.coordinates[index]!;
          assert.ok(least <= value && value <= most);
        }
        const tip = acceptStaged(placeFramesIn({ ...timed, pose, frames, relations: [] }))[0]!.at.position;
        const dz: number = tip.z - 2 * length;
        return Math.sqrt(tip.x * tip.x + tip.y * tip.y + dz * dz);
      });
      results.push({
        jointLimited, atKnots: Math.max(...gaps.filter((_, i) => i % 8 === 0)), between: Math.max(...gaps),
        folds: work.knots.map(({ pose }) => Array.from(pose.bodies[0]!.values)),
      });
    }
    if (change === "inside" || change === "gap") return;
    assert.ok(results.every(({ between }) => between <= TRIAL_SETTING.tolerance.distance), JSON.stringify(results));
    assert.deepEqual(results[0]!.folds, results[1]!.folds);
  });

  // A leg that pushes its root off, and the boom of a crane that lowers it, both faster at the end.
  // The third stands 0.02 degrees beside its place when it begins. The last two were led through a pose that
  // was found for their end while the root was still 2 mm lower.
  const [late, early] = [[3 / 4, 15 / 16, 63 / 64], [1 / 64, 1 / 16, 1 / 4]] as const;
  for (const [name, length, from, speed, gain, end, beside, shares, lower] of [
    ["a leg of 0.6 m", 0.3, 0.42, 0.5, 19.6, 0.08, 0, late, null],
    ["a boom of 6 m", 3, 5, -1, -8, 0.32, 0, late, null],
    ["a leg that stands beside its place", 0.3, 0.42, 0.5, 19.6, 0.08, 0.02, early, null],
    ["a led leg", 0.3, 0.42, 0.5, 19.6, 0.08, 0, late, 0.002],
    ["a led boom", 3, 5, -1, -8, 0.32, 0, late, 0.002],
  ] as const) test(`${name} turns no faster through close solves than its foot asks`, (): void => {
    const open = { type: "open" } as const;
    const highAt = (t: number): number => from + speed * t + 0.5 * gain * t * t;
    const kneeAt = (t: number): number => (2 * AutoMovieGeometryMath.acos(highAt(t) / (2 * length)) * 180) / Math.PI;
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "push", end: atMoment("end"),
      bodies: [placeBody("leg", createReachRig("leg", ["x", "x"], length, 0), {}, true)],
      statements: [momentAt("begin", 0), momentAt("end", end), {
        type: "relation", id: "plant", meet: "frames", a: { type: "world" }, b: onBody("leg", "tip"), during: spanOf(atMoment("begin")),
        hold: { turnX: open, turnY: open, turnZ: open },
      }],
    });
    const base = acceptStaged(layBase(timed));
    const still = Float64Array.of(-kneeAt(0) / 2, kneeAt(0) + beside);
    /** The root on its way, lower by some metres, with the joints at rest or on their way to a pose at the end. */
    const move = (by: number, led: Float64Array | null): IMovement => {
      const coefficients = new Float64Array(12);
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 8, end, by - highAt(0), -speed, by - highAt(end), -speed - gain * end);
      return acceptStaged(playMovement(timed, { ...base, led: [{ body: 0, interval: { start: 0, end } }], corrections: [], masses: [], stated: base.stated.map((one) => ({
        ...one, still, ...(led === null ? {} : { coordinates: Array.from(led, (value, index) => lineCurve("scalar", 0, end, [still[index]!], [value])) }),
        place: { kind: "place", width: 3, times: Float64Array.of(0, end), coefficients }, attitude: standCurve("attitude", [0, 0, 0, 1], { start: 0, end }),
      })) }));
    };
    const plant: number = timed.staging.statements.findIndex((one) => one.statement.id === "plant");
    const unknowns = [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }];
    const target = lower === null
      ? null
      : acceptStaged(poseTarget(timed, move(lower, null), { second: end, statements: [plant], open: unknowns, roots: [] }, [], [], []))!;
    const below: IMovement = move(0, target === null ? null : target.knot.pose.bodies[0]!.values);
    const interval = { start: 0, end };
    const counts: number[] = [];
    const work = acceptStaged(solveSpan({ ...timed, passes: { ...timed.passes, solvePose: (unit, props) => {
      const answer = timed.passes.solvePose(unit, props);
      if (props.rounds > 0) counts.push(answer.value.rounds);
      return answer;
    } } }, below, {
      span: {
        interval, violated: interval, violations: new Int32Array(0), worst: 0.06, seconds: Float64Array.of(0, end),
        statements: Int32Array.of(plant), unknowns,
      },
      between: shares.map((share) => share * end), knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
    }, target === null ? [] : [target]));
    const { pieces } = acceptStaged(playMovement(timed, { ...below, corrections: work.corrections }));
    const { times, coefficients: bends } = pieces[0]!.coordinates[1]!;
    const step: number = 1e-3 * end;
    const asked = (second: number): number => Math.abs(kneeAt(second - step) - 2 * kneeAt(second) + kneeAt(second + step)) / (step * step);
    const most: number = Math.max(...Array.from({ length: 9 }, (_, index) => asked((end * index) / 8)));
    // A cubic holds the ends of its time and not each acceleration between them.
    const taken: readonly number[] = Array.from({ length: times.length - 1 }, (_, piece) => [0, times[piece + 1]! - times[piece]!].map((at) =>
      Math.abs(2 * bends[4 * piece + 2]! + 6 * bends[4 * piece + 3]! * at))).flat();
    assert.ok(Math.max(...taken) <= 1.2 * most, JSON.stringify({ most, taken, counts, target: target && [target.near, target.knot.pose].map(({ bodies }) => Array.from(bodies[0]!.values)), away: work.knots.map((knot) => [knot.second, knot.pose.bodies[0]!.values[1]! - kneeAt(knot.second)]) }));
  });

  test("a new support at a completed step takes the moving root's speed before the first interior solve", () => {
    const open = { type: "open" } as const;
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "beginAtCut", end: atMoment("end"),
      bodies: [placeBody("arm", createReachRig("arm", ["y"], 1, 0), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("cut", 1), momentAt("end", 2),
        {
          type: "relation", id: "pin", a: { type: "world" }, b: onBody("arm", "tip"), meet: "frames",
          during: spanOf(atMoment("cut")),
          hold: { z: open, turnX: open, turnY: open, turnZ: open },
        },
      ],
    });
    const below = acceptStaged(playMovement(timed, {
      ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
    }));
    const pin = timed.staging.statements.findIndex((one) => one.statement.id === "pin");
    const interval = { start: 1, end: 2 };
    const work: ISpanWork = {
      span: {
        interval, violated: interval, violations: new Int32Array(), statements: Int32Array.of(pin),
        worst: 1.5, seconds: Float64Array.of(1.5, 2),
        unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
      },
      between: [], knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
    };
    for (const speed of [-0.24, 0.24]) {
      const pieces = below.pieces.map((one) => ({
        ...one, place: lineCurve("place", 0, 2, [-speed, 0, 0], [speed, 0, 0]),
      }));
      const calls: number[] = [];
      const measured: ITimed = { ...timed, passes: {
        ...timed.passes, solvePose: (unit, props) => {
          if (unit === `beginAtCut/${nameSecond(timed, 1)}/arm`) calls.push(props.rounds);
          return timed.passes.solvePose(unit, props);
        },
      } };
      const result = acceptStaged(solveSpan(measured, { ...below, pieces }, work, []));
      const curve = result.corrections[0]!.coordinates[0]!;
      assert.equal(curve.times[0], 1);
      assert.equal(curve.coefficients[0], 0);
      near(curve.coefficients[1]! * Math.PI / 180 + speed, 0, 1e-10, "world speed at landing");
      assert.deepEqual(result.findings, []);
      const again = acceptStaged(solveSpan(measured, { ...below, pieces }, result, []));
      assert.deepEqual(again.corrections, result.corrections);
      assert.deepEqual(calls, [0], "one rate solve, no pose search or repeat");
    }
  });

  test("a reused contact fits the joint rate to the moving root at either edge and inside of its hold", (): void => {
    const open = { type: "open" } as const;
    const results = [];
    for (const [arriving, leaving] of [[false, true], [true, false], [false, false]] as const) {
      const timed = timeStaging({
        ...TRIAL_SETTING, id: "contactRates", end: atMoment("end"),
        bodies: [placeBody("arm", createReachRig("arm", ["y"], 1, 0), {}, true)],
        statements: [
          momentAt("begin", 0), momentAt("edge", 1), momentAt("end", 2),
          {
            type: "relation", id: "pin", a: { type: "world" }, b: onBody("arm", "tip"), meet: "frames",
            during: spanOf(atMoment(arriving ? "edge" : "begin"), atMoment(leaving ? "edge" : "end")),
            hold: { z: { type: "held", value: 1 }, turnX: open, turnY: open, turnZ: open },
          },
        ],
      });
      const below = acceptStaged(playMovement(timed, {
        ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
      }));
      const pin = timed.staging.statements.findIndex((one) => one.statement.id === "pin");
      const unknowns = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
      const target = acceptStaged(poseTarget(
        timed, below, { second: 1, statements: [pin], open: unknowns, roots: [] }, [], [], [],
      ))!;
      assert.equal(target.knot.pose.bodies[0]!.rates, null);
      const interval = { start: arriving ? 1 : 0, end: leaving ? 1 : 2 };
      const work: ISpanWork = {
        span: {
          interval, violated: interval, violations: new Int32Array(0), statements: Int32Array.of(pin),
          worst: 1, seconds: Float64Array.of(1), unknowns,
        },
        between: [], knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
      };
      for (const speed of [0, -0.25, 0.5]) {
        const pieces = below.pieces.map((one) => ({
          ...one, place: lineCurve("place", 0, 2, [-speed, 0, 0], [speed, 0, 0]),
        }));
        const result = acceptStaged(solveSpan(timed, { ...below, pieces }, work, [target]));
        const knot = result.knots[0]!;
        const pose = leaving ? knot.before ?? knot.pose : knot.pose;
        const body = pose.bodies[0]!;
        const frames = timed.staging.statements[pin]!.frames.filter((frame) => frame.type === "fixed" && frame.body === 0);
        const tip = acceptStaged(placeFramesIn({ ...timed, pose, frames, relations: [] }))[0]!;
        assert.equal(body.values[0], 0);
        near(body.velocity!.linear.x, speed, 1e-10, "prescribed translation");
        near(tip.at.position.x, 0, 1e-10, "pinned position");
        if (speed === 0) assert.equal(knot.parts, target.knot.parts);
        results.push({ arriving, leaving, speed, rate: body.rates![0], tip: tip.velocity!.linear.x });
      }
    }
    assert.ok(results.every(({ tip }) => Math.abs(tip) <= 1e-8), JSON.stringify(results));
  });

  test("a reused release reports an unattainable speed and delivers rate findings once", (): void => {
    const open = { type: "open" } as const;
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "speedAtRelease", end: atMoment("end"),
      bodies: [placeBody("arm", createReachRig("arm", ["y"], 1, 0), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("edge", 1), momentAt("end", 2),
        {
          type: "relation", id: "pin", a: { type: "world" }, b: onBody("arm", "tip"), meet: "frames",
          during: spanOf(atMoment("begin"), atMoment("edge")),
          hold: { z: { type: "held", value: 1 }, turnX: open, turnY: open, turnZ: open },
        },
        {
          type: "goal", id: "raise", when: { type: "moment", at: atMoment("edge") },
          aim: {
            type: "frame", in: { type: "world" }, frame: onBody("arm", "tip"),
            hold: { z: { type: "held", value: 1 }, turnX: open, turnY: open, turnZ: open },
            velocity: { linear: { x: 0, y: 0.25, z: 0 } }, speedTolerance: 0.01,
          },
        },
      ],
    });
    const below = acceptStaged(playMovement(timed, {
      ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
    }));
    const statements = timed.staging.statements.flatMap(({ statement }, i) =>
      statement.type === "relation" || statement.type === "goal" ? [i] : []);
    const unknowns = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
    const target = acceptStaged(poseTarget(timed, below, { second: 1, statements, open: unknowns, roots: [] }, [], [], []))!;
    const interval = { start: 0, end: 1 };
    const work: ISpanWork = {
      span: {
        interval, violated: interval, violations: new Int32Array(0), statements: Int32Array.from(statements),
        worst: 1, seconds: Float64Array.of(1), unknowns,
      },
      between: [], knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
    };
    const pieces = below.pieces.map((one) => ({
      ...one, place: lineCurve("place", 0, 2, [-0.5, 0, 0], [0.5, 0, 0]),
    }));
    const warning = stagingFinding({
      kind: "missing", severity: "warning", segments: ["bodies", 0], value: null,
      expected: "A mass", reason: "The link has no mass.", fix: "State the mass.",
    });
    const issues: string[] = [];
    const error = stagingFinding({ ...warning, severity: "error", reason: "The load has no mass." });
    const rates: unknown[] = [];
    const measured: ITimed = { ...timed, passes: {
      ...timed.passes, tell: (issue) => issues.push(issue.reason),
      solvePose: (unit, props) => {
        const solved = timed.passes.solvePose(unit, props);
        if (props.rounds !== 0) return solved;
        rates.push(solved.value?.answers);
        return { ...solved, warnings: [...(solved.warnings ?? []), warning] };
      },
    } };
    const result = acceptStaged(solveSpan(measured, { ...below, pieces }, work, [target]));
    assert.deepEqual(issues, [warning.reason]);
    const fallback = acceptStaged(solveSpan({ ...measured, passes: {
      ...measured.passes, solvePose: (unit, props) => {
        const solved = measured.passes.solvePose(unit, props);
        return props.rounds === 0 ? { ...solved, success: false, errors: [error] } : solved;
      },
    } }, { ...below, pieces }, work, [target]));
    assert.deepEqual(issues, [warning.reason, error.reason, warning.reason]);
    assert.deepEqual(fallback.knots, result.knots);
    const knot = result.knots[0]!;
    assert.deepEqual(knot.asked.slice(0, target.knot.asked.length), target.knot.asked);
    assert.equal(knot.asked.length, target.knot.asked.length);
    assert.equal(knot.parts.length, knot.asked.length);
    for (const [i, part] of knot.parts.entries()) {
      assert.ok(knot.asked[i]!.after.every((prior) => prior >= 0 && prior < i));
      assert.ok(part.answers.every(({ statement }) => knot.asked[i]!.statements.includes(statement)));
    }
    const answers = knot.parts.flatMap((part) => part.answers);
    assert.deepEqual(answers.filter((one) => one.part !== "velocity.linear"),
      target.knot.parts.flatMap((part) => part.answers));
    const speed = answers.filter((one) => one.part === "velocity.linear");
    assert.equal(speed.length, 1, JSON.stringify({ rates, answers }));
    const { outcome } = speed[0]!;
    assert.equal(outcome.type, "nearest");
    near(outcome.remains.value, 0.25, 1e-8, "a horizontal hinge cannot raise its tip");
    assert.equal(speed[0]!.statement, statements[1]);
    assert.deepEqual(outcome.against, [{ type: "statement", statement: { path: ["pin"], passes: [] } }]);
    assert.deepEqual(collectHeld(result.knots), [{
      type: "nearest", second: 1, statement: statements[1], part: "velocity.linear", reason: null, against: outcome.against,
    }]);

    // A rate that ran out of rounds cannot borrow the pose's proof.
    const limited = acceptStaged(solveSpan({ ...timed, passes: {
      ...timed.passes, solvePose: (unit, props) => {
        const solved = timed.passes.solvePose(unit, props);
        return props.rounds === 0 ? { ...solved, value: { ...solved.value, stopped: "rounds" } } : solved;
      },
    } }, { ...below, pieces }, work, [target])).knots[0]!;
    assert.deepEqual(limited.parts.slice(0, target.knot.parts.length), target.knot.parts);
    assert.deepEqual(limited.parts.slice(target.knot.parts.length).flatMap((part) => part.answers), speed);
    assert.deepEqual(collectHeld([limited]), []);
  });

  test("a reused landing keeps the proof for an unreachable mark on its other side", (): void => {
    const open = { type: "open" } as const;
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "markAtLanding", end: atMoment("end"),
      bodies: [placeBody("arm", createReachRig("arm", ["y"], 1, 0), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("edge", 1), momentAt("end", 2),
        {
          type: "relation", id: "pin", a: { type: "world" }, b: onBody("arm", "tip"), meet: "frames",
          during: spanOf(atMoment("edge")),
          hold: { z: { type: "held", value: 1 }, turnX: open, turnY: open, turnZ: open },
        },
        goalOnPlace("mark", atMoment("edge"), onBody("arm", "tip"), { x: 0, y: 0, z: 2 }),
      ],
    });
    const below = acceptStaged(playMovement(timed, {
      ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
    }));
    const statements = timed.staging.statements.flatMap(({ statement }, i) =>
      statement.type === "relation" || statement.type === "goal" ? [i] : []);
    const unknowns = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
    const target = acceptStaged(poseTarget(timed, below, { second: 1, statements, open: unknowns, roots: [] }, [], [], []))!;
    const interval = { start: 1, end: 2 };
    const work: ISpanWork = {
      span: {
        interval, violated: interval, violations: new Int32Array(0), statements: Int32Array.from(statements),
        worst: 1, seconds: Float64Array.of(1), unknowns,
      },
      between: [], knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
    };
    const pieces = below.pieces.map((one) => ({
      ...one, place: lineCurve("place", 0, 2, [-0.5, 0, 0], [0.5, 0, 0]),
    }));
    const result = acceptStaged(solveSpan(timed, { ...below, pieces }, work, [target]));
    const knot = result.knots[0]!;
    const proof = target.knot.parts.flatMap((part) => part.answers)
      .find(({ statement, part }) => statement === statements[1] && part === "z")!;
    assert.equal(proof.outcome.type, "impossible", JSON.stringify(proof));
    near(proof.outcome.remains.value, 1, 1e-8, "the mark is twice the length of the arm");
    assert.deepEqual(knot.asked, target.knot.asked);
    assert.deepEqual(knot.parts.flatMap((part) => part.answers), target.knot.parts.flatMap((part) => part.answers));
    assert.deepEqual(collectHeld(result.knots), collectHeld([target.knot]));
    const frames = timed.staging.statements[statements[0]!]!.frames.filter((frame) => frame.type === "fixed" && frame.body === 0);
    const tip = acceptStaged(placeFramesIn({ ...timed, pose: knot.pose, frames, relations: [] }))[0]!;
    near(tip.velocity!.linear.x, 0, 1e-8, "the landing still holds");
  });

  test("an already matched relative contact needs no rate solve and a transfer asks each side once", (): void => {
    // The pin is on the first link. The next joint can turn without moving the pin.
    const arm: IAutoMovieRig = {
      ...createReachRig("arm", ["y", "x"], 1, 0),
      sites: createReachRig("tip", ["y"], 1, 0).sites!,
    };
    const open = { type: "open" } as const;
    const samples = [];
    for (const mode of ["still", "unrelated", "together", "cancelled", "drift", "transfer"]) {
      const transfer = mode === "transfer";
      const timed = timeStaging({
        ...TRIAL_SETTING, id: "relative", end: atMoment("end"),
        bodies: [
          placeBody("arm", arm, {}, true),
          placeBody("rail", createReachRig("rail", ["x"], 1, 0), {}, true),
        ],
        statements: [
          momentAt("begin", 0), momentAt("edge", 1), momentAt("end", 2),
          {
            type: "relation", id: "pin", a: onBody("rail"), b: onBody("arm", "tip"), meet: "frames",
            during: spanOf(atMoment("edge")),
            hold: { z: { type: "held", value: 1 }, turnX: open, turnY: open, turnZ: open },
          },
          ...(transfer ? [goalOnPlace("mark", atMoment("edge"), onBody("arm", "tip"), { x: 0, y: 0, z: 1 })] : []),
        ],
      });
      const below = acceptStaged(playMovement(timed, {
        ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
      }));
      const statements = timed.staging.statements.flatMap(({ statement }, i) =>
        statement.type === "relation" || statement.type === "goal" ? [i] : []);
      const unknowns = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
      const target = acceptStaged(poseTarget(timed, below, { second: 1, statements, open: unknowns, roots: [] }, [], [], []))!;
      const interval = { start: 1, end: 2 };
      const work: ISpanWork = {
        span: {
          interval, violated: interval, violations: new Int32Array(0), statements: Int32Array.from(statements),
          worst: 1, seconds: Float64Array.of(1), unknowns,
        },
        between: [], knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
      };
      const speed = mode === "still" || mode === "unrelated" ? 0 : 0.5;
      const rail = mode === "together" ? speed : 0;
      const turn = mode === "cancelled" ? -speed * 180 / Math.PI : 0;
      const distal = mode === "unrelated" ? 12 : 0;
      const pieces = below.pieces.map((one) => {
        const dx = one.body === 0 ? speed : rail;
        return {
          ...one, place: lineCurve("place", 0, 2, [-dx, 0, 0], [dx, 0, 0]),
          coordinates: one.body === 1 ? one.coordinates : [turn, distal].map((rate) =>
            rate === 0 ? null : lineCurve("scalar", 0, 2, [-rate], [rate])),
        };
      });
      const calls: (readonly [string, number, number | undefined, number | undefined])[] = [];
      const issues: string[] = [];
      let orders = 0;
      let sweeps = 0;
      let placements = 0;
      const measured: ITimed = { ...timed, passes: {
        ...timed.passes, tell: (issue) => issues.push(issue.reason),
        sweepTree: (props) => { ++sweeps; return timed.passes.sweepTree(props); },
        placeFrames: (props) => { ++placements; return timed.passes.placeFrames(props); },
        orderSolve: (props) => { ++orders; return timed.passes.orderSolve(props); },
        solvePose: (unit, props) => {
          const answer = timed.passes.solvePose(unit, props);
          calls.push([props.side, props.rounds, props.near.bodies[0]!.rates?.[0], answer.value.pose.bodies[0]!.rates?.[0]]);
          return answer;
        },
      } };
      const frames = timed.staging.statements[statements[0]!]!.frames.slice(0, 2);
      const initial = acceptStaged(readPose({ ...timed, pieces, bodies: [0, 1], second: 1, side: "right" }));
      const start = acceptStaged(placeFramesIn({ ...timed, pose: initial, frames, relations: [] }));
      const result = acceptStaged(solveSpan(measured, { ...below, pieces }, work, [target]));
      const knot = result.knots[0]!;
      const final = acceptStaged(placeFramesIn({ ...timed, pose: knot.pose, frames, relations: [] }));
      const relative = (pair: typeof start): number => pair[1]!.velocity!.linear.x - pair[0]!.velocity!.linear.x;
      const expected = transfer || mode === "drift" ? speed : 0;
      near(relative(start), expected, 1e-8, "incoming relative rate");
      near(relative(final), 0, 1e-8, "matched relative rate");
      near(final[1]!.at.position.z - final[0]!.at.position.z, 1, 1e-10, "fixed pin");
      near(knot.pose.bodies[0]!.rates![1]!, distal, 1e-8, "unrelated motion");
      assert.deepEqual(knot.parts.flatMap((one) => one.answers), target.knot.parts.flatMap((one) => one.answers));
      assert.deepEqual(issues, []);
      assert.deepEqual(calls.map(([side]) => side), transfer ? ["right", "left"] : expected === 0 ? [] : ["right"]);
      samples.push({ mode, incoming: relative(start), outgoing: relative(final), sweeps, placements, orders, calls,
        maximum: transfer ? 2 : expected === 0 ? 0 : 1 });
    }
    assert.ok(samples.every(({ calls, maximum }) => calls.length <= maximum), JSON.stringify(samples));
    assert.deepEqual(samples.map(({ sweeps, placements, orders, calls }) => [sweeps, placements, orders, calls.length]), [
      [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0], [0, 0, 1, 1], [0, 0, 2, 2],
    ], JSON.stringify(samples));
  });

  test("a new common mass velocity reopens independently posed targets at the same centre", (): void => {
    const { timed, movement } = makeFixture([
      momentAt("mark", 1),
      wishFrame({ id: "left", when: { type: "moment", at: atMoment("mark") }, of: onBody("a"), hold: { x: 0 } }),
      wishFrame({ id: "right", when: { type: "moment", at: atMoment("mark") }, of: onBody("b"), hold: { x: 5 } }),
    ]);
    const statements = ["left", "right"].map((id) =>
      timed.staging.statements.findIndex((one) => one.statement.id === id));
    const unknowns = [0, 1].map((body) => ({ body, root: true, coordinates: new Int32Array() }));
    const target = acceptStaged(poseTarget(timed, movement, {
      second: 1, statements, open: unknowns, roots: [0, 1],
    }, [], [], []))!;
    assert.equal(target.knot.asked.length, 2);
    const interval = { start: 0, end: 2 };
    const work: ISpanWork = {
      span: {
        interval, violated: interval, violations: new Int32Array(), statements: Int32Array.from(statements),
        worst: 1, seconds: Float64Array.of(1), unknowns,
      },
      between: [], knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
    };
    const moved: IMovement = {
      ...movement,
      masses: [{
        bodies: Int32Array.of(0, 1), phase: 0, interval, mass: 2, load: null,
        centre: lineCurve("place", 0, 2, [2.5, -1, 0], [2.5, 1, 0]),
      }],
    };
    const replayed = acceptStaged(solveSpan(timed, moved, work, [target])).knots[0]!;
    const complete = acceptStaged(solveSpan(timed, moved, work, [])).knots[0]!;
    assert.equal(replayed.asked.length, 1);
    assert.deepEqual(replayed.asked, complete.asked);
    assert.deepEqual(replayed.pose, complete.pose);
    assert.deepEqual(replayed.asked[0]!.unknowns, unknowns);
    near(replayed.pose.bodies.reduce((sum, one) => sum + one.velocity!.linear.y, 0) / 2,
      1, 1e-9, "speed of the shared centre");
  });

  test("one writer reopens for a changed centre velocity at an unchanged position", (): void => {
    const { timed, movement } = makeFixture([
      momentAt("mark", 1),
      wishFrame({ id: "left", when: { type: "moment", at: atMoment("mark") }, of: onBody("a"), hold: { x: 0 } }),
    ]);
    const statement = timed.staging.statements.findIndex((one) => one.statement.id === "left");
    const unknowns = [{ body: 0, root: true, coordinates: new Int32Array() }];
    const target = acceptStaged(poseTarget(timed, movement, {
      second: 1, statements: [statement], open: unknowns, roots: [0],
    }, [], [], []))!;
    const interval = { start: 0, end: 2 };
    const work: ISpanWork = {
      span: {
        interval, violated: interval, violations: new Int32Array(), statements: Int32Array.of(statement),
        worst: 1, seconds: Float64Array.of(1), unknowns,
      },
      between: [], knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
    };
    for (const speed of [1, -1]) {
      const moved: IMovement = {
        ...movement,
        masses: [{
          bodies: Int32Array.of(0), phase: 0, interval, mass: 1, load: null,
          centre: lineCurve("place", 0, 2, [0, -speed, 0], [0, speed, 0]),
        }],
      };
      const replayed = acceptStaged(solveSpan(timed, moved, work, [target]));
      const complete = acceptStaged(solveSpan(timed, moved, work, []));
      assert.deepEqual(replayed.knots[0]!.pose, complete.knots[0]!.pose);
      assert.deepEqual(replayed.findings, complete.findings);
      near(replayed.knots[0]!.pose.bodies[0]!.velocity!.linear.y, speed, 1e-9, "centre velocity");
    }
  });

  test("only a reusable target needs a mass check and each group supplies its centre once", (): void => {
    const { timed, movement } = makeFixture([
      momentAt("mark", 1), keepRoot("a"),
      goalOnPlace("here", atMoment("mark"), onBody("a"), TRIAL_ORIGIN.position),
    ]);
    const statement = timed.staging.statements.findIndex((one) => one.statement.id === "here");
    const unknowns = [{ body: 0, root: true, coordinates: new Int32Array(0) }];
    const target = acceptStaged(poseTarget(timed, movement, {
      second: 1, statements: [statement], open: unknowns, roots: [0],
    }, [], [], []))!;
    const interval = { start: 0, end: 2 };
    const bodies = Int32Array.of(0);
    const work: ISpanWork = {
      span: {
        interval, violated: interval, violations: new Int32Array(0), statements: Int32Array.of(statement),
        worst: 1, seconds: Float64Array.of(1), unknowns,
      },
      between: [], knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
    };
    const events: string[] = [];
    const measured: ITimed = { ...timed, passes: {
      ...timed.passes,
      sweepTree: (props) => {
        if (props.want.mass) events.push("mass");
        return timed.passes.sweepTree(props);
      },
      solvePose: (unit, props) => {
        events.push("solve");
        return timed.passes.solvePose(unit, props);
      },
    } };
    const missing = refuseMass("support", "missing", null, "Mass", "Mass is missing.", "State mass.");
    const results = [];
    for (const [root, centre] of [[0, 0], [0.1, 0], [0, 0.1]] as const) {
      const moved: IMovement = {
        ...movement,
        pieces: movement.pieces.map((one) => one.body === 0
          ? { ...one, place: standCurve("place", [root, 0, 0], interval) } : one),
        masses: [{ bodies, phase: 0, interval, mass: 1, centre: standCurve("place", [centre, 0, 0], interval), load: null }],
      };
      const result = acceptStaged(solveSpan(measured, moved, work, [target]));
      const knot = result.knots[0]!;
      near(knot.pose.bodies.find((one) => one.body === 0)!.root.position.x, 0, TRIAL_SETTING.tolerance.distance, "mark");
      results.push({ root, centre, events: events.splice(0) });
      if (root === 0 && centre === 0) {
        const failed: ITimed = { ...timed, passes: { ...timed.passes,
          sweepTree: (props) => props.want.mass ? missing : timed.passes.sweepTree(props),
        } };
        assert.equal(solveSpan(failed, moved, work, [target]), missing);
      }
    }
    // A single record can ask for its centre and its support edges.
    const pose = acceptStaged(readPose({ ...timed, pieces: movement.pieces, bodies: [0, 1], second: 1, side: "right" }));
    const centre = { bodies, centre: [0, 0, 0], edges: [], velocity: null, rank: 1 } as const;
    const edge = { ...centre, centre: [null, null, null], edges: [{ normal: { x: 1, y: 0, z: 0 }, most: 1 }] } as const;
    assert.equal(acceptStaged(fitsMasses(measured, pose, [centre, edge])), true);
    const same = events.splice(0);
    assert.equal(acceptStaged(fitsMasses(measured, pose, [centre, { ...edge, bodies: Int32Array.of(1) }])), false);
    const different = events.splice(0);
    const outside = { ...edge, edges: [{ ...edge.edges[0], most: -1 }] };
    assert.equal(acceptStaged(fitsMasses(measured, pose, [centre, outside])), false);
    assert.deepEqual(events.splice(0), ["mass"]);
    const failSecond: ITimed = { ...timed, passes: { ...measured.passes,
      sweepTree: (props) => {
        if (props.pose.body !== 1) return measured.passes.sweepTree(props);
        events.push("missing");
        return missing;
      },
    } };
    const other = { ...edge, bodies: Int32Array.of(1) };
    assert.equal(fitsMasses(failSecond, pose, [centre, edge, other]), missing);
    assert.deepEqual(events.splice(0), ["mass", "missing"]);
    assert.equal(acceptStaged(fitsMasses(failSecond, pose, [centre, outside, other])), false);
    assert.deepEqual(events.splice(0), ["mass"]);
    assert.deepEqual({ results, same, different }, {
      results: [
        { root: 0, centre: 0, events: ["mass"] },
        { root: 0.1, centre: 0, events: ["solve"] },
        { root: 0, centre: 0.1, events: ["mass", "solve"] },
      ],
      same: ["mass"], different: ["mass", "mass"],
    });
  });

  test("a reused target keeps the tip on its mark when small joint turns add up", (): void => {
    const arm = createReachRig("arm", ["y", "y"], 1, 0);
    const timed = timeStaging({
      ...TRIAL_SETTING,
      id: "reach",
      end: atMoment("end"),
      bodies: [placeBody("arm", arm, {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("end", 2),
        goalOnPlace("mark", atMoment("end"), onBody("arm", "tip"), { x: 0, y: 0, z: 2 }),
      ],
    });
    const first = acceptStaged(playMovement(timed, {
      ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
    }));
    const mark = timed.staging.statements.findIndex((one) => one.statement.id === "mark");
    const open = [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }];
    const target = acceptStaged(poseTarget(
      timed, first, { second: 2, statements: [mark], open, roots: [] }, [], [], [],
    ))!;
    const work: ISpanWork = {
      span: {
        interval: { start: 0, end: 2 }, violated: { start: 2, end: 2 },
        violations: new Int32Array(0), statements: Int32Array.of(mark),
        worst: 2, seconds: Float64Array.of(2), unknowns: open,
      },
      between: [], knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
    };
    // A quarter degree is within the angle tolerance. Over two links the
    // two turns move the tip by more than a centimetre.
    for (const angle of [0, 0.25, -0.25]) {
      const pieces = first.pieces.map((one) => ({
        ...one, still: Float64Array.of(angle, angle), coordinates: [null, null],
      }));
      for (const locked of [false, true]) {
        const locks = locked ? [{
          statement: mark, body: 0, coordinate: 0, interval: work.span.interval, value: angle, rate: 0,
        }] : [];
        const result = acceptStaged(solveSpan(timed, { ...first, pieces, locks }, work, [target]));
        const knot = result.knots[0]!;
        const tip = acceptStaged(placeFramesIn({
          passes: timed.passes, staging: timed.staging, pose: knot.pose,
          frames: timed.staging.statements[mark]!.frames.filter((frame) => frame.type === "fixed" && frame.body === 0),
          relations: [],
        }))[0]!.at.position;
        near(tip.x, 0, TRIAL_SETTING.tolerance.distance, "reach along x");
        near(tip.z, 2, TRIAL_SETTING.tolerance.distance, "reach along z");
        if (locked) assert.equal(knot.pose.bodies[0]!.values[0], angle);
        assert.equal(knot.parts === target.knot.parts, !locked || angle === 0);
      }
    }
    const original = target.knot.pose.bodies[0]!;
    const detached = { link: 2, frame: { ...original.root, position: { x: 1, y: 0, z: 0 } }, velocity: null };
    const turn = AutoMovieGeometryMath.radians(0.00005) / 2;
    const rotated = {
      ...original.root, rotation: { x: 0, y: AutoMovieGeometryMath.sin(turn), z: 0, w: AutoMovieGeometryMath.cos(turn) },
    };
    for (const body of [{ ...original, parted: [detached] }, { ...original, root: rotated }]) {
      const old = { ...target, knot: { ...target.knot, pose: { bodies: [body] } } };
      const result = acceptStaged(solveSpan(timed, first, work, [old]));
      const current = result.knots[0]!;
      assert.notEqual(current.parts, old.knot.parts);
      assert.deepEqual(current.pose.bodies[0]!.parted, original.parted);
      assert.deepEqual(current.pose.bodies[0]!.root, original.root);
    }
  });

  test("a kept direction reads the changed opening even when the closing pose is unchanged", (): void => {
    const block = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const timed: ITimed = timeStaging({
      ...TRIAL_SETTING,
      id: "remember",
      end: atMoment("end"),
      bodies: [placeBody("moving", block), placeBody("other", block)],
      statements: [
        momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
        {
          type: "relation", id: "align", meet: "frames", a: { type: "world" }, b: onBody("moving"),
          during: spanOf(atMoment("begin")),
          hold: { x: { type: "kept", at: atMoment("begin") }, turnY: { type: "open" } },
        },
      ],
    });
    const first: IMovement = acceptStaged(playMovement(timed, {
      ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
    }));
    const relation: number = timed.staging.statements.findIndex((one) => one.statement.id === "align");
    const open = [{ body: 0, root: true, coordinates: new Int32Array(0) }];
    const at = (second: number, prior: readonly ISolvedKnot[]) => acceptStaged(poseTarget(
      timed, first, { second, statements: [relation], open, roots: [0] }, [], prior, [],
    ))!;
    const start = at(0, []);
    const end = at(2, [start.knot]);
    const work: ISpanWork = {
      span: {
        interval: { start: 0, end: 2 }, violated: { start: 2, end: 2 },
        violations: new Int32Array(0), statements: Int32Array.of(relation),
        worst: 2, seconds: Float64Array.of(2), unknowns: open,
      },
      between: [], knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
    };
    for (const offset of [0, 0.5, -0.25]) {
      // The other body also moves, but the relation never reads it.
      const pieces: readonly IAutoMovieResolvedPieces[] = first.pieces.map((one) => ({
        ...one,
        place: lineCurve("place", 0, 2, [one.body === 0 ? offset : 3, 0, 0], [0, 0, 0]),
      }));
      const fixed: ISpanWork = acceptStaged(solveSpan(timed, { ...first, pieces }, work, [start, end]));
      const closing: ISolvedKnot = fixed.knots[0]!;
      const placed = closing.pose.bodies.find((one) => one.body === 0)!;
      near(placed.root.position.x, offset, TRIAL_SETTING.tolerance.distance, "kept world x");
      assert.equal(closing.parts === end.knot.parts, offset === 0, "reuse only the same input");
      assert.deepEqual(fixed.findings, []);
    }

    // The sample and the earlier answer have exactly the same position.
    // Only an earlier answer can also supply a clearance restart.
    const middle = at(1, [start.knot]);
    const moment = timed.schedule.seconds.indexOf(0);
    for (const inside of [false, true])
      for (const available of [false, true])
        for (const solved of [false, true]) {
          const prior = available ? [start.knot] : [];
          const target = {
            ...middle,
            knot: { ...middle.knot, openings: [{ moment, solved }] },
          };
          const trial: ISpanWork = {
            ...work,
            span: {
              ...work.span,
              violated: work.span.interval,
              worst: 1,
              seconds: Float64Array.from([...prior.map((one) => one.second), inside ? 2 : 1]),
            },
            between: inside ? [1] : [],
            knots: inside ? [...prior, end.knot] : prior,
            under: [],
          };
          const result = acceptStaged(solveSpan(timed, first, trial, [target]));
          const current = result.knots.find((one) => one.second === 1)!;
          const facts = JSON.stringify({ inside, available, solved });
          assert.equal(current.parts === middle.knot.parts, available === solved, facts);
          const placed = current.pose.bodies.find((one) => one.body === 0)!;
          near(placed.root.position.x, 0, TRIAL_SETTING.tolerance.distance, facts);
          assert.deepEqual(result.findings, [], facts);
        }
  });

  test("indexes cached knots in O(N) across 32 vs 64 seconds and ignores unrelated body corrections", (): void => {
    const { timed, movement } = makeFixture();
    const runCount = (n: number): number => {
      const seconds: number[] = Array.from({ length: n }, (_, i) => (2 * i) / (n - 1));
      const counter = { reads: 0 };
      const work: ISpanWork = makeCachedWork(seconds, counter);
      // Add an unrelated correction on body 1: body 0's span must still hit `isSame === true` with 0 re-solves!
      const unrelatedCorr: IAutoMovieResolvedPieces = {
        body: 1,
        interval: { start: 0, end: 2 },
        holder: -1,
        place: standCurve("place", [0.1, 0, 0], { start: 0, end: 2 }),
        attitude: null,
        coordinates: [],
        still: new Float64Array(0),
      };
      const calls: string[] = [];
      const res = solveSpan(
        { ...timed, passes: {
          ...timed.passes,
          solvePose: (unit, request) => {
            calls.push(unit);
            return timed.passes.solvePose(unit, request);
          },
        } },
        { ...movement, corrections: [unrelatedCorr] },
        work,
        [],
      );
      assert.equal(res.success, true);
      assert.equal(res.value.under?.length, 0, "unrelated body 1 correction must not enter body 0's under list");
      assert.deepEqual(calls, []);
      assert.deepEqual(res.value.findings, []);
      assert.equal(res.value.knots.length, n);
      for (const [i, knot] of res.value.knots.entries()) assert.equal(knot, work.knots[i]);
      return counter.reads;
    };

    const reads32: number = runCount(32);
    const reads64: number = runCount(64);
    assert.ok(reads32 > 0);
    // Linear O(N) Map lookup: 64 cached knots must take <= 2x + constant reads of 32 (never O(N^2) ~4x!).
    assert.ok(
      reads64 <= 2 * reads32 + 16,
      `known knot lookup regressed to O(N^2): reads(32)=${reads32}, reads(64)=${reads64}`,
    );
  });
});

test("one unchanged solve order serves all the knots of its interval", (): void => {
  const results = [];
  for (const count of [4, 8]) for (const switches of [false, true]) {
    const target = (body: string, begin: string) => ({
      ...goalOnPlace("keep" + body, atMoment(begin), onBody(body, "tip"), { x: 0, y: 0, z: 1 }),
      when: spanOf(atMoment(begin)),
    });
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "order", end: atMoment("end"),
      bodies: [
        placeBody("first", createReachRig("first", ["y"], 1, 0), {}, true),
        placeBody("second", createReachRig("second", ["x", "y"], 0.5, 0), {}, true),
      ],
      statements: [
        momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
        target("first", "begin"), target("second", switches ? "middle" : "begin"),
      ],
    });
    const initial = acceptStaged(playMovement(timed, {
      ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
    }));
    const interval = { start: 0, end: 2 };
    const seconds = Float64Array.from({ length: count }, (_, i) => (2 * i + 1) / count);
    const span: IAutoMovieResolvedSpan = {
      interval, violated: interval, violations: new Int32Array(0),
      statements: Int32Array.from(timed.staging.statements.flatMap(({ statement }, index) =>
        statement.type === "goal" ? [index] : [])),
      worst: 1, seconds,
      unknowns: [0, 1].map((body) => ({
        body, root: false, coordinates: Int32Array.from(timed.staging.bodies[body]!.rig.coordinates.keys()),
      })),
    };
    const requests: string[] = [];
    const measured: ITimed = { ...timed, passes: {
      ...timed.passes,
      orderSolve: (props) => {
        const { active, open, rows } = props;
        requests.push(JSON.stringify([active, open, rows]));
        return timed.passes.orderSolve(props);
      },
    } };
    const answer = acceptStaged(solveSpan(measured, initial, {
      span, knots: [], between: [], corrections: [], findings: [], swings: [], halved: [], under: null,
    }, []));
    assert.deepEqual(answer.findings, []);
    assert.deepEqual(answer.knots.map(({ second }) => second), [...seconds]);
    for (const knot of answer.knots) {
      const bodies = switches && knot.second < 1 ? [0] : [0, 1];
      assert.deepEqual(knot.asked.flatMap(({ unknowns }) => unknowns.map(({ body }) => body)), bodies);
      assert.deepEqual(knot.parts.flatMap(({ answers }) => answers.map(({ statement, part, outcome }) =>
        [statement, part, outcome.type])),
      bodies.flatMap((body) => ["x", "y", "z"].map((axis) => [span.statements[body], axis, "met"])));
      for (const body of knot.pose.bodies)
        for (const value of body.values) near(value, 0, 1e-9, "the base already meets both goals");
    }
    results.push({ count, switches, orders: requests.length, distinct: new Set(requests).size });
  }
  assert.ok(results.every(({ switches, orders }) => orders <= (switches ? 2 : 1)), JSON.stringify(results));
});

test("cached corrections classify each lock once and join the exact open-left closed-right groups", (): void => {
  const counts = [];
  const replays: number[] = [];
  const regular = [4, 8].flatMap((size) => [false, true].map((together) => ({
    starts: Array.from({ length: size }, (_, i) => together ? 1 : i + 1),
    stops: Array.from({ length: size }, () => size + 1),
    open: size,
  })));
  // Once the inner holds expire, the outer hold leads again. The final
  // coordinate is outside the correction and cannot create another group.
  const nested = { starts: [1, 2, 2, 4, 3], stops: [7, 5, 3, 6, 8], open: 4 };
  for (const layout of [...regular, nested]) for (const density of [1, 2]) {
    const { starts, stops, open } = layout;
    const size: number = starts.length;
    const indices = Array.from({ length: size }, (_, i) => i);
    const stop: number = Math.max(...stops);
    const end: number = stop + 1;
    const rig = createReachRig("chain", indices.map((i) => i % 2 === 0 ? "x" : "y"), 0.25, 0);
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "holds", end: atMoment("end"), bodies: [placeBody("chain", rig, {}, true)],
      statements: [
        momentAt("begin", 0), ...starts.map((second, i) => momentAt("start" + i, second)),
        ...stops.map((second, i) => momentAt("release" + i, second)), momentAt("end", end),
        ...indices.map((i) => ({
          type: "lock" as const, id: "held" + i,
          coordinates: [{ body: "chain", of: "h" + i, axis: "turn" }],
          during: spanOf(atMoment("start" + i), atMoment("release" + i)),
        })),
      ],
    });
    const movement = acceptStaged(playMovement(timed, {
      ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
    }));
    assert.equal(movement.locks?.length, size);
    const seconds = Array.from({ length: density * end + 1 }, (_, i) => i / density);
    const cached = makeCachedWork(seconds, { reads: 0 });
    const interval = { start: 0, end };
    const work: ISpanWork = {
      ...cached,
      span: {
        ...cached.span, interval, violated: interval,
        unknowns: [{ body: 0, root: false, coordinates: Int32Array.from(indices.slice(0, open)) }],
      },
      knots: cached.knots.map((knot) => ({
        ...knot, pose: { bodies: knot.pose.bodies.map((body) => ({
          ...body, values: new Float64Array(size), rates: new Float64Array(size),
        })) },
      })),
    };
    // The join before each group sees earlier groups alone. At a release
    // the coordinate is still locked. At its opening it still moves freely.
    const groups = [...new Set(starts), Infinity];
    const expected = layout === nested
      ? [
        seconds.filter((t) => t <= 1 || t > 7),
        seconds.filter((t) => t <= 2 || t > 6),
        seconds.filter((t) => t <= 4 || t > 6),
        seconds,
      ]
      : groups.map((next) => seconds.filter((t) => t <= next || t > stop));
    for (const reverse of [false, true]) {
      const joined: number[][] = [];
      let folded = 0;
      const measured: ITimed = { ...timed, passes: {
        ...timed.passes,
        foldMotion: (props) => {
          ++folded;
          return timed.passes.foldMotion(props);
        },
        joinPoses: (props) => {
          joined.push(props.knots.map(({ second }) => second));
          return timed.passes.joinPoses(props);
        },
      } };
      let reads = 0;
      const locks: ILocked[] = movement.locks!.map((lock) => ({
        ...lock, interval: {
          get start() { ++reads; return lock.interval.start; }, end: lock.interval.end,
        },
      }));
      if (reverse) locks.reverse();
      const result: ISpanWork = acceptStaged(solveSpan(measured, { ...movement, locks }, work, []));
      assert.deepEqual(joined, expected);
      assert.deepEqual(result.knots, work.knots);
      assert.deepEqual(result.findings, []);
      replays.push(folded);
      counts.push({ size, density, starts, open, reverse, reads });
    }
  }
  assert.ok(replays.every((calls) => calls === 0), JSON.stringify(replays));
  assert.ok(counts.every(({ reads, open }) => reads <= open), JSON.stringify(counts));
});


test("a new interior hinge pose sees both neighbours and a repeated correction needs no solves", () => {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "bounded", end: atMoment("end"),
    bodies: [placeBody("arm", drawChain("arm", [{ length: 1, freedom: { speed: 20 } }]), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      {
        ...goalOnPlace("stand", atMoment("begin"), onBody("arm", "tip"), { x: 0, y: 1, z: 0 }),
        when: spanOf(atMoment("begin")),
      },
    ],
  });
  const initial = acceptStaged(playMovement(timed, {
    ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
  }));
  const interval = { start: 0, end: 1 };
  const span: IAutoMovieResolvedSpan = {
    interval, violated: interval, violations: new Int32Array(), worst: 0.25,
    seconds: Float64Array.of(0, 1),
    statements: Int32Array.of(timed.staging.statements.findIndex(({ statement }) => statement.id === "stand")),
    unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
  };
  const work: ISpanWork = {
    span, between: [0.25], knots: [], corrections: [], findings: [], swings: [], halved: [], under: null,
  };
  const requests: Parameters<typeof timed.passes.solvePose>[1][] = [];
  const measured: ITimed = { ...timed, passes: {
    ...timed.passes,
    solvePose: (unit, request) => {
      requests.push(request);
      return timed.passes.solvePose(unit, request);
    },
  } };
  const cold = acceptStaged(solveSpan(measured, initial, work, []));
  assert.deepEqual(cold.findings, []);
  assert.deepEqual(cold.knots.map(({ second }) => second), [0, 0.25, 1]);
  const bounded = requests.filter(({ rounds, reach }) => rounds > 0 && reach?.other !== undefined);
  assert.equal(bounded.length, 1);
  const { reach } = bounded[0]!;
  assert.equal(reach!.jointsOnly, true);
  assert.equal(reach!.over, 0.25);
  assert.equal(reach!.other!.over, 0.75);
  assert.deepEqual(reach!.from, cold.knots[0]!.pose);
  assert.deepEqual(reach!.other!.from, cold.knots[2]!.pose);
  requests.length = 0;
  const warm = acceptStaged(solveSpan(measured, initial, cold, []));
  assert.equal(requests.length, 0);
  assert.deepEqual(warm.knots, cold.knots);
  assert.deepEqual(warm.findings, cold.findings);
  assert.deepEqual(warm.corrections, cold.corrections);
  for (const missing of ["rates", "velocity"] as const) {
    const knots = cold.knots.map((knot) => knot.second !== 0.25 ? knot : {
      ...knot,
      before: { bodies: knot.pose.bodies.map((one) => ({ ...one, [missing]: null })) },
    });
    requests.length = 0;
    const repaired = acceptStaged(solveSpan(measured, initial, { ...cold, knots }, []));
    assert.ok(requests.length > 0);
    assert.deepEqual(repaired.knots, cold.knots);
    assert.deepEqual(repaired.corrections, cold.corrections);
    assert.deepEqual(repaired.findings, cold.findings);
  }
});

test.each([10, 30])("joint travel reopens only the two ends that cannot be reached in one second at %i degrees", (angle) => {
  const radians = angle * Math.PI / 180;
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "travel", end: atMoment("end"),
    bodies: [placeBody("arm", drawChain("arm", [{ length: 1, freedom: { speed: 20 } }]), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      goalOnPlace("first", atMoment("begin"), onBody("arm", "tip"), { x: 0, y: 1, z: 0 }),
      goalOnPlace("last", atMoment("end"), onBody("arm", "tip"), {
        x: 0, y: AutoMovieGeometryMath.cos(radians), z: AutoMovieGeometryMath.sin(radians),
      }),
    ],
  });
  const below = acceptStaged(playMovement(timed, {
    ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
  }));
  const interval = { start: 0, end: 1 };
  const span: IAutoMovieResolvedSpan = {
    interval, violated: interval, violations: new Int32Array(), worst: 1,
    seconds: Float64Array.of(0, 1),
    statements: Int32Array.from(["first", "last"], (id) => timed.staging.statements.findIndex(({ statement }) => statement.id === id)),
    unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
  };
  const reopened: string[] = [];
  const work = acceptStaged(solveSpan({ ...timed, passes: {
    ...timed.passes,
    solvePose: (unit, request) => {
      if (request.rounds > 0 && request.reach?.jointsOnly) {
        // The narrowed request is at zero. Its unit retains the staging moment.
        reopened.push(unit);
        assert.equal(request.reach.over, 1);
        assert.equal(request.reach.other, undefined);
      }
      return timed.passes.solvePose(unit, request);
    },
  } }, below, {
    span, between: [], knots: [], corrections: [], findings: [], swings: [], halved: [], under: null,
  }, []));
  assert.deepEqual(reopened, angle > 20 ? [0, 1].map((second) => `travel/${nameSecond(timed, second)}/arm`) : []);
  assert.deepEqual(work.knots.map(({ second }) => second), [0, 1]);
  const [a, b] = work.knots.map(({ pose }) => pose.bodies[0]!.values[0]!);
  assert.ok(Math.abs(b! - a!) <= 20 + 1e-10, JSON.stringify({ a, b }));
  const missed = work.knots.some(({ parts }) => parts.some(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")));
  assert.equal(missed, angle > 20);
});


test("a retry that loses the first contact keeps the original poses without solving the other end again", () => {
  const open = { type: "open" } as const;
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "plant", end: atMoment("end"),
    bodies: [placeBody("arm", drawChain("arm", [{ length: 1, freedom: { speed: 20 } }]), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("release", 0.25), momentAt("end", 1),
      {
        type: "relation", id: "pin", meet: "frames", a: { type: "world" }, b: onBody("arm", "tip"),
        during: spanOf(atMoment("begin"), atMoment("release")),
        hold: {
          x: { type: "held", value: 0 }, y: { type: "held", value: 1 }, z: { type: "held", value: 0 },
          turnX: open, turnY: open, turnZ: open,
        },
      },
      goalOnPlace("last", atMoment("end"), onBody("arm", "tip"), { x: 0, y: Math.sqrt(3) / 2, z: 0.5 }),
    ],
  });
  const below = acceptStaged(playMovement(timed, {
    ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
  }));
  const interval = { start: 0.25, end: 1 };
  const asked: string[] = [];
  const work = acceptStaged(solveSpan({ ...timed, passes: {
    ...timed.passes,
    solvePose: (unit, request) => {
      if (request.rounds > 0) asked.push(unit);
      return timed.passes.solvePose(unit, request);
    },
  } }, below, {
    span: {
      interval, violated: interval, violations: new Int32Array(), worst: 1,
      seconds: Float64Array.of(0.25, 1),
      statements: Int32Array.from(["pin", "last"], (id) => timed.staging.statements.findIndex(({ statement }) => statement.id === id)),
      unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
    },
    between: [], knots: [], corrections: [], findings: [], swings: [], halved: [], under: null,
  }, []));
  assert.deepEqual(asked, [0.25, 1, 0.25].map((second) => `plant/${nameSecond(timed, second)}/arm`));
  assert.equal(work.knots.length, 2);
  assert.ok(work.knots.every(({ parts }) => parts.some(({ answers }) =>
    answers.length > 0 && answers.every(({ outcome }) => outcome.type === "met"))));
  assert.equal(work.unreachable?.length, 1);
});

test.each([100, 1000])("two folds of one contact that an acceleration of %i cannot join are solved together once", (acceleration) => {
  checkFolds({ acceleration }, acceleration === 100);
});

test("two folds stay in contact when a speed cap shortens the reach from rest", () => {
  // Each limit alone permits 125 degrees in a second. Together they permit
  // 109.375 from rest and 93.75 with a stop at the far end.
  checkFolds({ acceleration: 500, speed: 125 }, true);
});

function checkFolds(freedom: { acceleration: number; speed?: number }, twice: boolean): void {
  const mark = { x: 0, y: Math.sqrt(3), z: 0 };
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "folds", end: atMoment("end"),
    bodies: [placeBody("arm", drawChain("arm", [{ length: 1, freedom }, { length: 1, freedom }]), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      goalOnPlace("first", atMoment("begin"), onBody("arm", "tip"), mark),
      goalOnPlace("last", atMoment("end"), onBody("arm", "tip"), mark),
    ],
  });
  const initial = acceptStaged(playMovement(timed, {
    ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
  }));
  // The movement folds the arm over to the other side, at rest at both ends.
  const eased = (from: number, to: number) => {
    const coefficients = new Float64Array(4);
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 0, 1, from, 0, to, 0);
    return { kind: "scalar" as const, width: 1 as const, times: Float64Array.of(0, 1), coefficients };
  };
  const below: IMovement = { ...initial, pieces: initial.pieces.map((one) => ({
    ...one, coordinates: [eased(-30, 30), eased(60, -60)],
  })) };
  const interval = { start: 0, end: 1 };
  const asks: string[] = [];
  const measured: ITimed = { ...timed, passes: {
    ...timed.passes,
    solvePose: (unit, request) => {
      if (request.rounds > 0) asks.push(unit);
      return timed.passes.solvePose(unit, request);
    },
  } };
  const work = acceptStaged(solveSpan(measured, below, {
    span: {
      interval, violated: interval, violations: new Int32Array(), worst: 1,
      seconds: Float64Array.of(0, 1),
      statements: Int32Array.from(["first", "last"], (id) => timed.staging.statements.findIndex(({ statement }) => statement.id === id)),
      unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
    },
    between: [], knots: [], corrections: [], findings: [], swings: [], halved: [], under: null,
  }, []));
  assert.deepEqual(asks, (twice ? [0, 1, 0, 1] : [0, 1]).map((second) => `folds/${nameSecond(timed, second)}/arm`));
  assert.ok(work.knots.every(({ parts }) => parts.every(({ answers }) => answers.every(({ outcome }) => outcome.type === "met"))));
  const [from, to] = work.knots.map(({ pose }) => pose.bodies[0]!.values[1]!);
  // At rest at both ends a joint turns by a quarter of its acceleration within one second.
  assert.equal(Math.abs(to! - from!) > 25, !twice);
  if (freedom.speed !== undefined) assert.ok(Math.abs(to! - from!) < 1e-8, JSON.stringify([from, to]));
  // Neither knot is new to the next call, so none is asked again.
  asks.length = 0;
  assert.deepEqual(acceptStaged(solveSpan(measured, below, work, [])).knots, work.knots);
  assert.deepEqual(asks, []);
}

test.each([
  // Half a second at 60 degrees per second is 30. From the straight leg the knee comes to 30 degrees in the middle, 42 mm
  // off. The end that gives way stays at 15 degrees, 9 mm off.
  { name: "a bend of acceleration keeps its time and lets the last end give way", bend: { second: 0.5, rate: 0, acceleration: 500 }, bends: [50, 45, 0], ranks: [1, 1, 1], speed: 60, asked: [0, 1, 0.5, 0.5, 1], angles: [50, 45, 15] },
  { name: "a rounding difference between tangents leaves the acceleration bend free", bend: { second: 0.5, rate: Number.EPSILON, acceleration: 500 }, bends: [50, 45, 0], ranks: [1, 1, 1], speed: 60, asked: [0, 1, 0.5, 0.5, 1], angles: [50, 45, 15] },
  { name: "a rate jump that needs the split on its own still fixes an acceleration bend", bend: { second: 0.5, rate: 16, acceleration: 500 }, bends: [50, 45, 0], ranks: [1, 1, 1], speed: 60, asked: [0, 1, 0.5], angles: [50, 30, 0] },
  { name: "a jump of rate still fixes the middle pose", bend: { second: 0.5, rate: 1, acceleration: 0 }, bends: [50, 45, 0], ranks: [1, 1, 1], speed: 60, asked: [0, 1, 0.5], angles: [50, 30, 0] },
  { name: "its last end gives way", bends: [50, 45, 0], ranks: [1, 1, 1], speed: 60, asked: [0, 1, 0.5, 0.5, 1], angles: [50, 45, 15] },
  { name: "its first end gives way", bends: [0, 45, 50], ranks: [1, 1, 1], speed: 60, asked: [0, 1, 0.5, 0.5, 0], angles: [15, 45, 50] },
  // At full speed from one end to the other, both ends hold the middle, so each of them is tried.
  { name: "one of two alike ends gives way", bends: [60, 45, 0], ranks: [1, 1, 1], speed: 60, asked: [0, 1, 0.5, 0.5, 0, 0.5, 1], angles: [60, 45, 15] },
  // The other way round the end would miss more than the middle does.
  { name: "a dearer end stays", bends: [0, 0, 45], ranks: [1, 1, 1], speed: 60, asked: [0, 1, 0.5, 0.5, 1], angles: [0, 15, 45] },
  { name: "a weaker end gives way at any price", bends: [0, 0, 45], ranks: [1, 1, 2], speed: 60, asked: [0, 1, 0.5, 0.5, 1], angles: [0, 0, 30] },
  { name: "a stronger end stays", bends: [50, 45, 0], ranks: [1, 2, 1], speed: 60, asked: [0, 1, 0.5, 0.5, 1], angles: [50, 30, 0] },
  { name: "nothing is asked again within the speed", bends: [50, 45, 0], ranks: [1, 1, 1], speed: 100, asked: [0, 1, 0.5], angles: [50, 45, 0] },
])("a leg whose knee is too slow between two poses: $name", ({ bend, bends, ranks, speed, asked, angles }) => {
  const seconds = [0, 0.5, 1];
  const names = ["first", "middle", "last"];
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "stretch", end: atMoment("end"),
    bodies: [placeBody("leg", drawChain("leg", [
      { length: 0.5 }, { length: 0.5, freedom: { range: { least: 0, most: 150 }, speed } },
    ]), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("half", 0.5), momentAt("end", 1),
      ...["begin", "half", "end"].map((moment, index) => ({
        ...goalOnPlace(names[index]!, atMoment(moment), onBody("leg", "tip"), {
          x: 0, y: AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(bends[index]! / 2)), z: 0,
        }),
        rank: ranks[index]!,
      })),
    ],
  });
  const below = acceptStaged(playMovement(timed, {
    ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
  }));
  const interval = { start: 0, end: 1 };
  const asks: string[] = [];
  const measured: ITimed = { ...timed, passes: {
    ...timed.passes,
    solvePose: (unit, request) => {
      if (request.rounds > 0) asks.push(unit);
      return timed.passes.solvePose(unit, request);
    },
  } };
  const work = acceptStaged(solveSpan(measured, below, {
    span: {
      interval, violated: interval, violations: new Int32Array(), worst: 1,
      seconds: Float64Array.of(0, 1),
      statements: Int32Array.from(names, (id) => timed.staging.statements.findIndex(({ statement }) => statement.id === id)),
      ...(bend && { bends: [bend] }),
      unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
    },
    between: [0.5], knots: [], corrections: [], findings: [], swings: [], halved: [], under: null,
  }, []));
  assert.deepEqual(asks, asked.map((second) => `stretch/${nameSecond(timed, second)}/leg`));
  assert.deepEqual(work.knots.map(({ second }) => second), seconds);
  const knees = work.knots.map(({ pose }) => pose.bodies[0]!.values[1]!);
  // The tolerance of 5 mm lets a nearly straight knee keep some bend, so an angle is compared by the length it gives.
  const lengthOf = (bend: number): number => AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(bend / 2));
  knees.forEach((knee, index) => assert.ok(
    Math.abs(lengthOf(knee) - lengthOf(angles[index]!)) <= TRIAL_SETTING.tolerance.distance, JSON.stringify(knees),
  ));
  for (const index of [1, 2]) assert.ok(Math.abs(knees[index]! - knees[index - 1]!) <= speed / 2 + 1e-9, JSON.stringify(knees));
  // Whoever gives way says so. The answer of each knot tells how far its tip lies from the place that is asked there.
  const { distance } = TRIAL_SETTING.tolerance;
  const missed = work.knots.map(({ parts }, index) => {
    const answers = parts.flatMap((part) => part.answers).filter(({ statement }) =>
      timed.staging.statements[statement]!.statement.id === names[index]);
    assert.ok(answers.length > 0, `no answer to ${names[index]}`);
    return Math.max(...answers.map(({ outcome }) =>
      outcome.type === "nearest" || outcome.type === "impossible" ? Math.abs(outcome.remains.value) : 0));
  });
  knees.forEach((knee, index) => {
    const miss = Math.abs(lengthOf(knee) - lengthOf(bends[index]!));
    if (miss > distance) near(missed[index]!, miss, distance / 10, `the miss of ${names[index]}, ${JSON.stringify(knees)}`);
    else assert.equal(missed[index], 0, `${names[index]} is met, ${JSON.stringify(knees)}`);
  });
  // What was asked with its neighbours once is not asked again.
  asks.length = 0;
  assert.deepEqual(acceptStaged(solveSpan(measured, below, work, [])).knots, work.knots);
  assert.deepEqual(asks, []);
});

test.each([32, 64])("a growing prefix visits %i answers once even when an opening first lies ahead", (count) => {
  const done: ISolvedKnot[] = [];
  const { solved, solvedAt } = solvedPrefix(done);
  let visits = 0;
  for (let i = 0; i < count; ++i) {
    assert.equal(solvedAt(i), undefined);
    const knot = { get second() { ++visits; return i; }, pose: { bodies: [] }, asked: [], parts: [] };
    done.push(knot, { ...knot, second: i });
    assert.equal(solvedAt(i), knot);
    assert.equal(solvedAt(0), done[0]);
    assert.equal(solvedAt(i + 1), undefined);
  }
  assert.equal(solved, done);
  assert.equal(visits, 2 * count, "one read to make the duplicate and one to index the first");
});

test("reopening two neighbours leaves an independent earlier pose in place", () => {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "local", end: atMoment("end"),
    bodies: [placeBody("arm", drawChain("arm", [{ length: 1, freedom: { speed: 20 } }]), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
      goalOnPlace("earlier", atMoment("begin"), onBody("arm", "tip"), { x: 0, y: 1, z: 0 }),
      goalOnPlace("first", atMoment("middle"), onBody("arm", "tip"), { x: 0, y: 1, z: 0 }),
      goalOnPlace("last", atMoment("end"), onBody("arm", "tip"), { x: 0, y: Math.sqrt(3) / 2, z: 0.5 }),
    ],
  });
  const below = acceptStaged(playMovement(timed, {
    ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
  }));
  const interval = { start: 0, end: 2 };
  const asks: string[] = [];
  const work = acceptStaged(solveSpan({ ...timed, passes: {
    ...timed.passes,
    solvePose: (unit, request) => {
      if (request.rounds > 0) asks.push(unit);
      return timed.passes.solvePose(unit, request);
    },
  } }, below, {
    span: {
      interval, violated: interval, violations: new Int32Array(), worst: 2,
      seconds: Float64Array.of(0, 1, 2),
      statements: Int32Array.from(["earlier", "first", "last"], (id) => timed.staging.statements.findIndex(({ statement }) => statement.id === id)),
      unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
    },
    between: [], knots: [], corrections: [], findings: [], swings: [], halved: [], under: null,
  }, []));
  assert.deepEqual(asks, [0, 1, 2, 1, 2].map((second) => `local/${nameSecond(timed, second)}/arm`));
  assert.deepEqual(work.knots.map(({ second }) => second), [0, 1, 2]);
  const angles = work.knots.map(({ pose }) => pose.bodies[0]!.values[0]!);
  assert.equal(angles[0], 0);
  for (const i of [1, 2]) assert.ok(Math.abs(angles[i]! - angles[i - 1]!) <= 20 + 1e-10, JSON.stringify(angles));
});

test("reopening strained interior between knots passes both adjacent neighbours and keeps untouched interior knots", () => {
  checkReopening({ acceleration: 100 });
});

test("a reversal that only the combined speed and acceleration limits exclude reopens both neighbours", () => {
  // The last half second starts at -120 degrees/s. Reaching -250 and stopping again
  // costs (130² + 250²) / 4800 degrees out of the 125 needed for a full-speed crossing.
  checkReopening({ acceleration: 2400, speed: 250 });
});

function checkReopening(freedom: { acceleration: number; speed?: number }): void {
  const mark = { x: 0, y: Math.sqrt(3), z: 0 };
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "interior-reopen", end: atMoment("end"),
    bodies: [placeBody("arm", drawChain("arm", [
      { length: 1, freedom },
      { length: 1, freedom },
    ]), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("t0", 0.25), momentAt("t1", 0.5), momentAt("t2", 1), momentAt("t3", 1.5), momentAt("end", 2),
      goalOnPlace("g0", atMoment("begin"), onBody("arm", "tip"), mark),
      goalOnPlace("g05", atMoment("t0"), onBody("arm", "tip"), mark),
      goalOnPlace("g1", atMoment("t1"), onBody("arm", "tip"), mark),
      goalOnPlace("g2", atMoment("t2"), onBody("arm", "tip"), mark),
      goalOnPlace("g3", atMoment("t3"), onBody("arm", "tip"), mark),
      goalOnPlace("g4", atMoment("end"), onBody("arm", "tip"), mark),
    ],
  });
  const initial = acceptStaged(playMovement(timed, {
    ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
  }));
  const foldStep = (a: number, b: number) => {
    const coefficients = new Float64Array(12);
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 0, 1, a, 0, a, 0);
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 4, 0.5, a, 0, b, 0);
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 8, 0.5, b, 0, b, 0);
    return { kind: "scalar" as const, width: 1 as const, times: Float64Array.of(0, 1, 1.5, 2), coefficients };
  };
  const below: IMovement = {
    ...initial,
    pieces: initial.pieces.map((one) => ({
      ...one,
      coordinates: [foldStep(-30, 30), foldStep(60, -60)],
    })),
  };
  const interval = { start: 0, end: 2 };
  const reopenedOver: Map<string, readonly number[]> = new Map();
  const asks: string[] = [];
  const work = acceptStaged(solveSpan({ ...timed, passes: {
    ...timed.passes,
    solvePose: (unit, request) => {
      if (request.rounds > 0) {
        asks.push(unit);
        if (asks.filter((entry) => entry === unit).length > 1 && request.reach?.jointsOnly) {
          reopenedOver.set(unit, [
            request.reach.over,
            ...(request.reach.other ? [request.reach.other.over] : []),
          ].sort((a, b) => a - b));
        }
      }
      return timed.passes.solvePose(unit, request);
    },
  } }, below, {
    span: {
      interval, violated: interval, violations: new Int32Array(), worst: 1.5,
      seconds: Float64Array.of(0, 2),
      statements: Int32Array.from(["g0", "g05", "g1", "g2", "g3", "g4"], (id) =>
        timed.staging.statements.findIndex(({ statement }) => statement.id === id)),
      unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
    },
    between: [0.25, 0.5, 1, 1.5], knots: [], corrections: [], findings: [], swings: [], halved: [], under: null,
  }, []));
  const unitAt = (second: number): string => `interior-reopen/${nameSecond(timed, second)}/arm`;
  assert.equal(asks.filter((entry) => entry === unitAt(0)).length, 1, JSON.stringify(asks));
  if (freedom.speed === undefined) {
    assert.equal(asks.filter((entry) => entry === unitAt(0.25)).length, 1, JSON.stringify(asks));
    assert.equal(asks.filter((entry) => entry === unitAt(2)).length, 1, JSON.stringify(asks));
    assert.deepEqual(reopenedOver.get(unitAt(1)), [0.5, 0.5], JSON.stringify([...reopenedOver]));
  } else {
    // A changed last knot invalidates the join below every interior pose.
    assert.deepEqual(asks, [0, 2, 0.25, 0.5, 1, 1.5, 2, 0.25, 0.5, 1, 1.5].map(unitAt));
    assert.deepEqual(reopenedOver.get(unitAt(2)), [0.5]);
  }
  assert.deepEqual(reopenedOver.get(unitAt(1.5)), [0.5, 0.5], JSON.stringify([...reopenedOver]));
  assert.deepEqual(work.knots.map(({ second }) => second), [0, 0.25, 0.5, 1, 1.5, 2]);
}
