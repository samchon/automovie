import type { IAutoMovieRig, IAutoMovieStagingStatement } from "@automovie/interface";
import { AutoMoviePhysicsImpact } from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import type { AutoMovieKinematicsSolveOrder } from "../../services/AutoMovieKinematicsSolveOrder";
import { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { findingsOf } from "../finding-placing/findingsOf";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { placeFramesIn } from "../frame-moving/placeFramesIn";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import { replayLoads } from "../leg-solving/replayLoads";
import { massAt } from "../mass-leading/massAt";
import { beginPose } from "../pose-solve/beginPose";
import { readState } from "../pose-solve/readState";
import { stateProblem } from "../pose-solve/stateProblem";
import { tryDirect } from "../pose-solve/tryDirect";
import { layBase } from "../root-carrying/layBase";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { solveSpan } from "../span-correcting/solveSpan";
import type { IReplay } from "../span-recalling/IReplay";
import { repeatSolve } from "../span-recalling/repeatSolve";
import { DEFAULT_RANKS } from "../staging-reading/DEFAULT_RANKS";
import { impactBody } from "../strike-resolving/impactBody";
import { impactsAt } from "../strike-resolving/impactsAt";
import { strikesAt } from "../strike-resolving/strikesAt";
import { prepareMovement } from "../target-solving/prepareMovement";
import { recallPoses } from "../target-solving/recallPoses";
import { solveSecond } from "../target-solving/solveSecond";
import { weighRig } from "../target-solving/weighRig";
import { PERSON_LIFTS_STAGING } from "../test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { playStated } from "../test/playStated";
import { supportRig } from "../test/support/supportRig";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { playBlow } from "../test/trial/playBlow";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { wishFrame } from "../test/wishFrame";
import { prepareSolvePlan } from "./prepareSolvePlan";

test("the order is shared only for consecutive equal inputs of the same span", (): void => {
  const { passes, staging, reads } = timeStaging({
    ...PERSON_LIFTS_STAGING,
    statements: PERSON_LIFTS_STAGING.statements.map((one) =>
      one.type === "relation" && one.id === "holds" ? { ...one, hold: {} } : one),
  });
  const number = (id: string): number => {
    const index = staging.statements.findIndex(({ statement }) => statement.id === id);
    assert.ok(index >= 0);
    return index;
  };
  const active = Int32Array.from(["left-stands", "right-stands", "holds"], number);
  const rows = Int32Array.of(active[0]!);
  const coordinates = Int32Array.of(0);
  const open = [
    { body: 1, root: true, coordinates },
    { body: 2, root: true, coordinates: new Int32Array(0) },
  ];
  type Request = AutoMovieKinematicsSolveOrder.IProps;
  const query: Request = { reads, staging, open, rows, active };
  const warning = stagingFinding({
    kind: "missing", segments: [], value: null, expected: "An order",
    severity: "warning", reason: "Trial diagnostic.", fix: "Check the trial inputs.",
  });
  let calls: number = 0;
  let reject: boolean = false;
  const plan = prepareSolvePlan((asked) => {
    ++calls;
    if (reject) return { success: false, value: null, errors: [{ ...warning, severity: "error" }] };
    return { ...passes.orderSolve(asked), warnings: [warning] };
  });
  const check = (asked: Request, count: number): void => {
    const answer = plan.order(asked);
    assert.deepEqual(answer, { ...passes.orderSolve(asked), warnings: [warning] });
    assert.equal(calls, count);
  };
  const leaders = plan.leaders(staging, active);
  check(query, 1);
  assert.deepEqual(acceptStaged(passes.orderSolve(query)).carried, [{ body: 2, statement: number("holds") }]);
  check({ ...query, active: active.slice(), open: open.map((one) => ({ ...one, coordinates: one.coordinates.slice() })),
    rows: rows.slice() }, 1);
  coordinates[0] = 1;
  check(query, 2);
  open[0]!.root = false;
  check(query, 3);
  rows[0] = number("holds");
  check(query, 4);
  assert.deepEqual(acceptStaged(passes.orderSolve(query)).carried, []);
  assert.equal(plan.leaders(staging, active.slice()), leaders);
  active[0] = number("high");
  assert.notEqual(plan.leaders(staging, active), leaders);
  check(query, 5);
  check({ ...query, reads: { ...reads } }, 6);
  check({ ...query, staging: { ...staging } }, 7);
  check(query, 8);
  reject = true;
  const another = { ...query, open: null };
  const failed = plan.order(another);
  assert.equal(failed.success, false);
  assert.deepEqual(failed.errors, [{ ...warning, severity: "error" }]);
  reject = false;
  check(another, 10);
  check(another, 10);
  check(query, 11);
  check({ ...query, open: [] }, 12);
  check(another, 13);
  const demand = { unknowns: [], unread: active.slice(), statements: new Int32Array() };
  check({ ...another, demand }, 14);
  check({ ...another, demand }, 14);
  check({ ...another, demand: { ...demand } }, 15);
  check(another, 16);
});

const zero = { x: 0, y: 0, z: 0 };
const up = { x: 0, y: 1, z: 0 };

function slide(id: string): IAutoMovieRig {
  const rig = drawChain(id, [{
    length: 0,
    motion: { type: "axes", axes: [{
      id: "lift", motion: "slide", direction: up, range: { least: -2, most: 2 }, rest: 0,
    }] },
  }]);
  return {
    ...rig,
    links: rig.links.map((link, index) => index === 0 ? {
      ...link, mass: { mass: 0, centre: zero, moments: zero, products: zero },
    } : {
      ...link, mass: { mass: 1, centre: zero, moments: { x: 1, y: 1, z: 1 }, products: zero },
    }),
  };
}

function drive(motor: number, offset: number, react: boolean, end = 1): ITimed {
  const tip = onBody("motor", "tip");
  const first = onBody("first", "tip");
  const statements: IAutoMovieStagingStatement[] = [
    momentAt("start", 0), momentAt("end", end),
    wishFrame({ id: "lift", of: tip, hold: { y: motor } }),
    wishFrame({ id: "follow", of: first, around: tip, hold: { y: offset } }),
    wishFrame({ id: "other", of: onBody("second", "tip"), around: tip, hold: { y: -0.25 } }),
    wishFrame({ id: "separate", of: onBody("away", "tip"), hold: { y: -0.5 } }),
  ];
  if (react) statements.push({
    type: "relation", id: "connection", a: tip, b: first,
    meet: "frames", during: spanOf(atMoment("start"), atMoment("end")),
    load: { type: "force", normal: 10 },
  });
  return timeStaging({
    ...TRIAL_SETTING, id: "driven", end: atMoment("end"),
    gravity: { x: 0, y: -10, z: 0 },
    bodies: ["motor", "first", "second", "away"].map((id) => placeBody(id, slide(id), {}, true)),
    statements,
  });
}

type Saved = (IReplay.ISolve<ISolvedKnot> | null)[];

type Scope = Partial<Pick<Parameters<typeof solveSecond>[1],
  "needed" | "masses" | "rated" | "guess" | "isAnswer" | "open" | "reach" | "repeats" | "stated"
>>;

function pose(timed: ITimed, previous?: Saved, scope: Scope = {}, together = false) {
  const saved: Saved = [];
  const empty = (): IReplay.IHistory => ({ folds: [], targets: [], spans: [] });
  const replay: IReplay = { now: empty() };
  if (previous) replay.before =
    previous[0]?.ground.staging.statements.length === timed.staging.statements.length
      ? empty()
      : { ...empty(), componentsOnly: true };
  const calls: number[][] = [];
  const widths: number[] = [];
  const requests: Parameters<IPasses["solvePose"]>[1][] = [];
  const findings: IPasses.IFinding[] = [];
  const passes: IPasses = {
    ...timed.passes,
    ...recallPoses({
      solvePose: (unit, request) => {
        requests.push(request);
        calls.push(request.part.unknowns.map((one) => one.body));
        widths.push(request.costs.length);
        return timed.passes.solvePose(unit, request);
      },
    }, replay),
    tell: (one) => { findings.push(one); },
  };
  const { pieces } = acceptStaged(layBase(timed));
  const open = scope.open ?? timed.staging.bodies.map((one, body) => ({
    body, root: !one.fixed, coordinates: Int32Array.from(one.rig.coordinates.keys()),
  }));
  // The reference gives all open freedoms to one solve before narrowing.
  const order: IPasses["orderSolve"] = (asked) => {
    const ordered = passes.orderSolve(asked);
    if (!ordered.success || !together) return ordered;
    return {
      ...ordered,
      value: {
        ...ordered.value,
        carried: [],
        parts: [{
          unknowns: open.filter(({ root, coordinates }) => root || coordinates.length),
          statements: asked.active.filter((number) => asked.staging.statements[number]!.rank !== null).sort(),
          after: new Int32Array(),
        }],
      },
    };
  };
  const answer = repeatSolve<ISolvedKnot>(
    { ...timed, replay, passes }, saved, previous, pieces, 0, { open, scope, together },
    (at) => solveSecond(at, {
      unit: "start", second: 0, pieces, open, stated: () => true, solved: [],
      plan: prepareSolvePlan(order), ...scope,
    }),
    (one) => one,
  );
  return { saved, calls, widths, requests, findings, knot: acceptStaged(answer) };
}

/** The rows the declarations actually ask for and their ordered writable columns. */
function matrices(result: ReturnType<typeof pose>) {
  return result.requests.map((request) => {
    const problem = stateProblem(request);
    const state = readState(problem, beginPose(problem));
    const rows = state.rows.flat().filter((row) => row.statement >= 0);
    const columns = problem.freedoms.map(({ body, coordinate, kind, axis }) => {
      const owner = request.part.unknowns[body]!.body;
      return coordinate < 0 ? [owner, kind, axis] : [owner, coordinate];
    });
    for (const row of rows) assert.equal(row.change.length, columns.length);
    return { rows: rows.length, columns };
  });
}

/** A push of 2 N s on one of two connected 1 kg slides transfers 1 N s. */
function load(timed: ITimed, knot: ISolvedKnot) {
  const bodies = knot.pose.bodies.slice(0, 2).map((one) =>
    acceptStaged(impactBody(timed, one, () => false)).body);
  const statement = timed.staging.statements.findIndex((one) => one.statement.id === "connection");
  const connection = timed.staging.statements[statement]?.statement;
  const normal = connection?.type === "relation" && connection.load?.type === "force"
    ? connection.load.normal : null;
  const point = bodies[0]!.links[1]!.origin;
  const a = { body: 0, link: 1, answers: true };
  const b = { body: 1, link: 1, answers: true };
  const impact = AutoMoviePhysicsImpact.resolve({
    bodies, touches: [],
    joins: statement < 0 ? [] : [{
      statement, a, b, point, rows: Float64Array.of(0, 0, 0, 0, 1, 0), speeds: Float64Array.of(0),
    }],
    pushes: [{ on: b, point, impulse: { x: 0, y: 2, z: 0 }, moment: null }],
  });
  const { gravity, tolerance } = timed.staging.staging;
  const support = typeof normal !== "number" ? null : timed.passes.measureSupport({
    gravity, mass: 1, centre: bodies[1]!.links[1]!.centre, acceleration: zero, turning: zero,
    force: zero, moment: zero, tolerance: tolerance.distance, loads: true,
    contacts: [{
      relation: statement, corners: [point], normal: up, friction: 0, pull: 0,
      force: normal, share: null, most: null, habit: null,
    }],
  });
  const after = acceptStaged(impact);
  near(after.bodies[0]!.rates[0]!, statement < 0 ? 0 : 1, 1e-12, "motor rate after impact");
  near(after.bodies[1]!.rates[0]!, statement < 0 ? 2 : 1, 1e-12, "first arm rate");
  assert.equal(support !== null, statement >= 0);
  if (support) {
    near(acceptStaged(support).loads![0]!.force.y, 10, 1e-12, "support in newtons");
    near(Math.abs(after.joins[0]![0]!), 1, 1e-12, "transferred impulse");
  } else assert.deepEqual(after.joins, []);
  return { support, impact };
}

test("one way motion dependency follows the motor and reopens a reciprocal reaction", () => {
  const split = [[0], [1], [2], [3]];
  let previous: Saved | undefined;
  const run = (motor: number, offset: number, reaction: boolean) => {
    const timed = drive(motor, offset, reaction);
    const full = pose(timed);
    const coupled = pose(timed, undefined, {}, true);
    const next = previous ? pose(timed, previous) : full;
    if (previous) assert.ok(next.calls.length < full.calls.length);
    assert.deepEqual(next.knot, full.knot);
    assert.deepEqual(next.findings, full.findings);
    assert.deepEqual(coupled.widths, [4]);
    assert.deepEqual(next.findings, coupled.findings);
    assert.deepEqual(load(timed, next.knot), load(timed, full.knot));
    const reference = load(timed, coupled.knot);
    assert.equal(reference.support !== null, reaction);
    assert.equal(acceptStaged(reference.impact).joins.length, reaction ? 1 : 0);
    assert.deepEqual(next.widths, next.calls.map((owners) => owners.length));
    const expected = [motor, motor + offset, motor - 0.25, -0.5];
    for (const one of next.knot.pose.bodies) {
      const other = coupled.knot.pose.bodies[one.body]!;
      near(one.values[0]!, expected[one.body]!, timed.staging.staging.tolerance.distance, "slide position");
      near(one.values[0]!, other.values[0]!, timed.staging.staging.tolerance.distance, "complete solve position");
      near(one.rates![0]!, 0, 1e-12, "slide rate before impact");
      near(one.rates![0]!, other.rates![0]!, 1e-12, "complete solve rate");
    }
    previous = next.saved;
    return next;
  };
  const cold = run(0.25, 0.125, false);
  assert.deepEqual(cold.calls, split);
  assert.deepEqual(matrices(cold), [0, 1, 2, 3].map((body) => ({ rows: 1, columns: [[body, 0]] })));
  assert.deepEqual(cold.knot.asked.map(({ after }) => [...after]), [[], [0], [0], []]);
  assert.deepEqual(run(0.25, 0, false).calls, [[1]]);
  assert.deepEqual(run(0.5, 0, false).calls, [[0], [1], [2]]);
  const coupled = run(0.75, 0, true);
  assert.deepEqual(coupled.calls, [[0, 1], [2]]);
  assert.deepEqual(matrices(coupled), [
    { rows: 8, columns: [[0, 0], [1, 0]] },
    { rows: 1, columns: [[2, 0]] },
  ]);
  assert.deepEqual(coupled.knot.asked.map(({ after }) => [...after]), [[], [0], []]);
  const connected = run(0.5, 0, true);
  assert.deepEqual(connected.calls, [[0, 1], [2]]);
  // Indexing the former partition is separate from solving the new one.
  // The coupled record owns two bodies. A downstream reader has its own.
  const visits: number[][] = [];
  previous = connected.saved.map((entry) => entry && ({
    ...entry, changes: entry.changes.map((change) => ({
      ...change,
      get unit() {
        visits.push(change.after!.part.unknowns.map(({ body }) => body));
        return change.unit;
      },
    })),
  }));
  const removed = run(0.25, 0, false);
  assert.deepEqual(visits, [[0, 1], [2], [3]]);
  assert.deepEqual(removed.calls, [[0], [1], [2]]);
  assert.deepEqual(removed.knot.asked, cold.knot.asked);
  assert.deepEqual(run(0.25, 0.125, false).calls, [[1]]);
});

test("one way motion dependency solves one changed follower at both widths and none on replay", () => {
  for (const size of [4, 8]) {
    const ids = Array.from({ length: size }, (_, i) => "arm" + i);
    const motor = onBody("motor", "tip");
    const build = (offset: number) => timeStaging({
      ...TRIAL_SETTING, id: "fan", end: atMoment("end"),
      bodies: ["motor", ...ids].map((id) => placeBody(id, slide(id), {}, true)),
      statements: [
        momentAt("start", 0), momentAt("end", 1),
        wishFrame({ id: "lift", of: motor, hold: { y: 0.25 } }),
        ...ids.map((id, index) => wishFrame({
          id: "follow" + index, of: onBody(id, "tip"), around: motor,
          hold: { y: index === 0 ? offset : -0.125 },
        })),
      ],
    });
    const cold = pose(build(0));
    const edited = build(0.125);
    const full = pose(edited);
    const changed = pose(edited, cold.saved);
    const same = pose(edited, changed.saved);
    assert.equal(cold.calls.length, size + 1);
    assert.equal(full.calls.length, size + 1);
    const tolerance = edited.staging.staging.tolerance.distance;
    for (const one of changed.knot.pose.bodies) {
      const before = cold.knot.pose.bodies[one.body]!;
      if (one.body !== 1) assert.deepEqual(one, before);
      near(before.values[0]!, one.body < 2 ? 0.25 : 0.125, tolerance, "original lift");
      near(one.values[0]!, one.body === 1 ? 0.375 : one.body === 0 ? 0.25 : 0.125, tolerance, "edited lift");
    }
    assert.deepEqual(cold.knot.asked.map(({ after }) => [...after]), [[], ...ids.map(() => [0])]);
    assert.deepEqual(changed.calls, [[1]]);
    assert.deepEqual(matrices(changed), [{ rows: 1, columns: [[1, 0]] }]);
    assert.deepEqual(same.calls, []);
    for (const result of [changed, same]) {
      assert.deepEqual(result.knot, full.knot);
      assert.deepEqual(result.findings, full.findings);
    }
  }
});

test("one way motion dependency renews a real load and transfers the stopping impulse", () => {
  const timed = drive(0.5, 0, true);
  const calls: number[] = [];
  const replay = replayLoads((unit, asked) => {
    calls.push(asked.part.unknowns[0]!.body);
    return timed.passes.solvePose(unit, asked);
  });
  const read = (): ISolvedKnot => pose({ ...timed, passes: {
    ...timed.passes,
    solvePose: (unit, asked) => {
      replay.enter(asked.part.unknowns[0]!.body);
      return replay.solvePose(unit, asked);
    },
  } }).knot;
  const first = read();
  assert.deepEqual(calls.splice(0), [0, 2, 3]);
  const reactions = measureRide(first.pose.bodies[1]!.values[0]!);
  replay.restart({ ...timed, steps: timed.staging.bodies.map((_, body) => ({
    stretches: [{ body, from: 0, to: 1 }], runs: [],
    after: body === 1 || body === 2 ? Int32Array.of(0) : new Int32Array(),
  })) }, { masses: [{ bodies: Int32Array.of(0, 1), phase: 0, interval: { start: 0, end: 1 },
    mass: 2, centre: standCurve("place", [0, 0.5, 0], { start: 0, end: 1 }), load: null }] }, [1]);
  const second = read();
  assert.deepEqual(calls, [0, 2]);
  assert.deepEqual(second, first);
  assert.deepEqual(measureRide(second.pose.bodies[1]!.values[0]!), reactions);
});

/** The solved travel over one second sets both the acceleration from
 * rest and the incoming speed at a separate constant-speed collision. */
function measureRide(height: number) {
  const half = { x: 0.1, y: 0.1, z: 0.1 };
  const top = { ...TRIAL_ORIGIN, position: { x: 0, y: 0.1, z: 0 } };
  const pad = createBlockRig({ id: "pad", half, mass: 2, sites: [{ id: "top", frame: top }] });
  const box = createBlockRig({ id: "box", half, mass: 1, sites: [{
    id: "sole", frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
  }] });
  const force = 9.81 + 2 * height;
  const carried = playStated({
    end: 1, bodies: [
      { id: "pad", rig: pad, fixed: true, place: [0, [0, 0, height], 0] },
      { id: "box", rig: box, by: { body: "pad", relation: "rests" }, place: [0, 0.2, 0] },
    ],
    statements: [
      { type: "relation", id: "rests", meet: "surfaces", during: spanOf(atMoment("start")),
        a: onBody("pad", "top"), b: onBody("box", "sole") },
      { type: "goal", id: "bears", when: { type: "moment", at: atMoment("last") },
        aim: { type: "measure", measure: { type: "load", relation: "rests", part: "normal" },
          within: { least: force, most: force }, tolerance: 0.001 } },
    ],
  });
  const [load] = AutoMovieKinematicsLoadReading.prepare(carried).read(1, "left");
  assert.ok(load?.type === "loaded");
  near(load.force.y, force, 1e-9, "accelerating payload");
  const report = acceptStaged(AutoMovieKinematicsStagingReporting.report({
    ...carried, laid: null, masses: [], held: [], rounds: [], untested: [], assumed: [],
  }));
  assert.deepEqual(report.statements[carried.numberOf("bears")]!.answers.map(({ outcome }) => outcome.type), ["met"]);
  const gains = playBlow({ law: { type: "solid", rebound: 1 } }, (timed, pieces) => {
    const hand = lineCurve("place", 0, 3, [0, -height, 0], [0, 2 * height, 0]);
    const hit = impactsAt(timed, pieces.map((one) => one.body === 0 ? { ...one, place: hand } : one),
      strikesAt(timed).get(1)!);
    assert.deepEqual(findingsOf(hit), []);
    assert.equal(hit.value.met.length, 1);
    for (const [body, sign] of [[0, -1], [1, 1]] as const)
      near(hit.value.gains.find((one) => one.body === body)!.impulse.y,
        sign * 2 * height, 1e-9, "equal masses exchange momentum");
    return hit.value.gains;
  });
  return { force: load.force, gains };
}

test("one way motion dependency rebuilds all components after a common clock change", () => {
  const first = pose(drive(0.25, 0.125, false));
  const timed = drive(0.25, 0.125, false, 2);
  const fresh = pose(timed);
  const edited = pose(timed, first.saved);
  assert.deepEqual(edited.calls, [[0], [1], [2], [3]]);
  assert.deepEqual(edited.knot, fresh.knot);
  assert.deepEqual(edited.findings, fresh.findings);
  assert.deepEqual(pose(timed, edited.saved).calls, []);
});

test("one way motion dependency compares the effective cost and guess of each arm", () => {
  const timed = drive(0.25, 0.125, false);
  const rig = timed.staging.bodies[1]!.rig;
  const weighted: ITimed = {
    ...timed, weights: new Map([[rig, { turn: 1, shift: 1, coordinates: Float64Array.of(3) }]]),
  };
  const prior = pose(timed);
  const cost = pose(weighted, prior.saved);
  assert.deepEqual(cost.calls, [[1]]);
  assert.deepEqual(cost.knot, pose(weighted).knot);
  const guess = cost.knot.pose;
  const initial = pose(weighted, undefined, { guess });
  const changed = {
    guess: { bodies: guess.bodies.map((one) =>
      one.body === 1 ? { ...one, values: Float64Array.of(0) } : one) },
  };
  const edited = pose(weighted, initial.saved, changed);
  assert.deepEqual(edited.calls, [[1]]);
  assert.deepEqual(edited.knot, pose(weighted, undefined, changed).knot);
});

test("a previous target cannot choose the fold for a guess or a bounded approach", () => {
  const timed = drive(0.25, 0.125, false);
  const prior = pose(timed);
  const read: number[] = [];
  const repeats: NonNullable<Scope["repeats"]> = (part) => {
    const body = part.unknowns[0]!.body;
    read.push(body);
    return prior.knot.parts[prior.knot.asked.findIndex((one) =>
      one.unknowns[0]!.body === body)]!;
  };
  const same = pose(timed, undefined, { repeats });
  assert.deepEqual(read, [0, 1, 2, 3]);
  assert.deepEqual(same.calls, []);
  assert.deepEqual(same.knot, prior.knot);
  read.length = 0;
  const guess = prior.knot.pose;
  for (const scope of [{ guess }, { guess, isAnswer: true }, { reach: { from: guess, over: 1 } }]) {
    const actual = pose(timed, undefined, { ...scope, repeats });
    const fresh = pose(timed, undefined, scope);
    assert.deepEqual(read, []);
    assert.deepEqual(actual.calls, [[0], [1], [2], [3]]);
    assert.deepEqual(actual.knot, fresh.knot);
    assert.deepEqual(actual.findings, fresh.findings);
  }
});

test("one way motion dependency keeps ordered findings and retries a reported solve", () => {
  const source = drive(0.25, 0.125, false);
  const warnings = ["motor", "first"].map((body) => stagingFinding({
    kind: "missing", segments: ["bodies", body], value: null, expected: "A recorded load",
    severity: "warning", reason: "A trial load was missing.", fix: "Specify the load.",
  }));
  const timed: ITimed = {
    ...source, passes: {
      ...source.passes,
      orderSolve: (input) => ({ ...source.passes.orderSolve(input), warnings }),
    },
  };
  const first = pose(timed);
  assert.deepEqual(first.findings, warnings);
  assert.deepEqual(first.saved, [null]);
  const second = pose(timed, first.saved);
  assert.deepEqual(second.calls, first.calls);
  assert.deepEqual(second.findings, warnings);
  assert.deepEqual(second.knot, first.knot);
});

test("one way motion dependency preserves a follower when a new reaction leaves its input unchanged", () => {
  const prior = pose(drive(0, 0, false));
  const linked = drive(0, 0, true);
  const joined = pose(linked, prior.saved);
  assert.deepEqual(joined.calls, [[0, 1]]);
  assert.deepEqual(joined.knot, pose(linked).knot);
  assert.deepEqual(joined.knot.pose, prior.knot.pose);
  assert.equal(load(linked, joined.knot).support?.success, true);
  const removed = pose(drive(0, 0, false), joined.saved);
  assert.deepEqual(removed.calls, [[0], [1]]);
  assert.deepEqual(removed.knot, prior.knot);
});

test("one way motion dependency treats a closed motor as a fixed input until it opens again", () => {
  const closed = {
    open: [1, 2, 3].map((body) => ({ body, root: false, coordinates: Int32Array.of(0) })),
  };
  const first = pose(drive(0.25, 0.125, false), undefined, closed);
  assert.deepEqual(first.calls, [[1], [2], [3]]);
  assert.deepEqual(first.knot.asked.map(({ after }) => [...after]), [[], [], []]);
  const timed = drive(0.5, 0.125, false);
  const unchanged = pose(timed, first.saved, closed);
  assert.deepEqual(unchanged.calls, []);
  assert.deepEqual(unchanged.knot, pose(timed, undefined, closed).knot);
  assert.equal(unchanged.knot.pose.bodies[0]!.values[0], 0);
  const reopened = pose(timed, unchanged.saved);
  assert.deepEqual(reopened.calls, [[0], [1], [2]]);
  assert.deepEqual(reopened.knot, pose(timed).knot);
  const shut = pose(timed, reopened.saved, closed);
  assert.deepEqual(shut.calls, [[1], [2]]);
  assert.deepEqual(shut.knot, unchanged.knot);
});

test("one way motion dependency notices a changed motor rate at the same position", () => {
  const moving = (speed: number) => timeStaging({
    ...TRIAL_SETTING, id: "motion", end: atMoment("end"),
    bodies: ["motor", "arm", "away"].map((id) => placeBody(id, slide(id), {}, true)),
    statements: [
      momentAt("start", 0), momentAt("end", 1),
      wishFrame({
        id: "go", of: onBody("motor", "tip"), hold: { y: 0 },
        speed: { velocity: { linear: { x: 0, y: speed, z: 0 } }, speedTolerance: 0.001 },
      }),
      wishFrame({
        id: "follow", of: onBody("arm", "tip"), around: onBody("motor", "tip"), hold: { y: 0 },
        speed: { velocity: { linear: zero }, speedTolerance: 0.001 },
      }),
      wishFrame({ id: "apart", of: onBody("away", "tip"), hold: { y: 0.125 } }),
    ],
  });
  const prior = pose(moving(0));
  const timed = moving(0.5);
  const changed = pose(timed, prior.saved);
  const fresh = pose(timed);
  assert.deepEqual(changed.calls, [[0], [1]]);
  assert.deepEqual(changed.knot, fresh.knot);
  assert.deepEqual(changed.findings, fresh.findings);
  for (const one of changed.knot.pose.bodies.slice(0, 2)) {
    assert.deepEqual(one.values, prior.knot.pose.bodies[one.body]!.values);
    near(one.rates![0]!, 0.5, 0.001, "both tips move together");
  }
});

/** Compare the complete physical answer, with the production order and with one joint solve. */
function jointAnswer(timed: ITimed, width: number, scope: Scope = {}): ISolvedKnot {
  const actual = pose(timed, undefined, scope);
  const reference = pose(timed, undefined, scope, true);
  assert.deepEqual(actual.widths, [width]);
  assert.deepEqual(actual.knot, reference.knot);
  assert.deepEqual(actual.findings, reference.findings);
  assert.deepEqual(actual.findings, []);
  return actual.knot;
}

function block(id: string) {
  return placeBody(id, createBlockRig({
    id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [],
  }));
}

test("two directions on one root spend its six freedoms once", () => {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "root", end: atMoment("end"), bodies: [block("box")],
    statements: [
      momentAt("start", 0), momentAt("end", 1),
      wishFrame({ id: "across", of: onBody("box"), hold: { x: 0.25 } }),
      wishFrame({ id: "lift", of: onBody("box"), hold: { y: 0.75 } }),
    ],
  });
  assert.deepEqual(matrices(pose(timed)), [{
    rows: 2,
    columns: ["shift", "spin"].flatMap((kind) => [0, 1, 2].map((axis) => [0, kind, axis])),
  }]);
  const { position } = jointAnswer(timed, 6).pose.bodies[0]!.root;
  assert.deepEqual(measureRide(position.y), measureRide(pose(timed, undefined, {}, true).knot.pose.bodies[0]!.root.position.y));
  near(position.x, 0.25, TRIAL_SETTING.tolerance.distance, "lateral displacement");
  near(position.y, 0.75, TRIAL_SETTING.tolerance.distance, "vertical displacement");
});

test("two carried loads open the same previously unwritten lift", () => {
  for (const loads of [["left", "right"], ["right", "left"]]) {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "carry", end: atMoment("end"),
      bodies: [placeBody("lift", slide("lift"), {}, true), ...loads.map(block)],
      statements: [
        momentAt("start", 0), momentAt("end", 1),
        ...loads.flatMap((id): IAutoMovieStagingStatement[] => [
          {
            id: `hold-${id}`, type: "relation", meet: "frames", lead: 1,
            a: onBody("lift", "tip"), b: onBody(id),
            during: spanOf(atMoment("start"), atMoment("end")),
          },
          wishFrame({ id: `raise-${id}`, of: onBody(id), hold: { y: 0.25 } }),
        ]),
      ],
    });
    const knot = jointAnswer(timed, 13);
    assert.deepEqual(knot.asked[0]!.unknowns.map(({ body, root, coordinates }) =>
      [body, root, ...coordinates]), [[0, false, 0], [1, true], [2, true]]);
    near(knot.pose.bodies[0]!.values[0]!, 0.25, TRIAL_SETTING.tolerance.distance, "shared lift");
    for (const load of knot.pose.bodies.slice(1))
      near(load.root.position.y, 0.25, TRIAL_SETTING.tolerance.distance, "carried height");
  }
});

test("a new lift writer precedes a follower reading its tip or another rigid load", () => {
  for (const around of [onBody("lift", "tip"), onBody("pointer")]) {
    const carry = (id: string): IAutoMovieStagingStatement => ({
      type: "relation", id: `carry-${id}`, meet: "frames", lead: 1,
      a: onBody("lift", "tip"), b: onBody(id),
      during: spanOf(atMoment("start"), atMoment("end")),
    });
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "read", end: atMoment("end"),
      bodies: [
        placeBody("lift", slide("lift"), {}, true), block("box"), block("pointer"),
        placeBody("follower", slide("follower"), {}, true),
        placeBody("away", slide("away"), {}, true),
      ],
      statements: [
        momentAt("start", 0), momentAt("end", 1),
        wishFrame({ id: "follow", of: onBody("follower", "tip"), around, hold: { y: 0.25 } }),
        wishFrame({ id: "apart", of: onBody("away", "tip"), hold: { y: -0.5 } }),
        carry("pointer"), carry("box"),
        wishFrame({ id: "raise", of: onBody("box"), hold: { y: 0.5 } }),
      ],
    });
    const { calls, widths, knot } = pose(timed);
    assert.deepEqual(calls, [[4], [0, 1], [3]]);
    assert.deepEqual(widths, [1, 7, 1]);
    assert.deepEqual(knot.asked.map(({ after }) => [...after]), [[], [], [1]]);
    assert.deepEqual(knot.carried?.map(({ body }) => body), [2]);
    near(knot.pose.bodies[2]!.root.position.y, 0.5, TRIAL_SETTING.tolerance.distance, "pointer on lift");
    near(knot.pose.bodies[3]!.values[0]!, 0.75, TRIAL_SETTING.tolerance.distance, "following height");
  }
});

function standOnFeet(rig: IAutoMovieRig): ITimed {
  return timeStaging({
    ...TRIAL_SETTING, id: "feet", end: atMoment("end"),
    bodies: [placeGround(), placeBody("pair", rig, {
      place: { ...TRIAL_ORIGIN, position: up },
    })],
    statements: [
      momentAt("start", 0), momentAt("end", 1),
      ...["left", "right"].map((name, index) => meetAt(
        name, spanOf(atMoment("start")),
        offsetFrom(onBody("ground", "floor"), { ...zero, x: index ? -0.125 : 0.125 }),
        onBody("pair", name + "Sole"),
      )),
    ],
  });
}

function legsAt(timed: ITimed): Scope {
  const legs = timed.staging.bodies[1]!.rig.coordinates.flatMap(({ of }, index) =>
    of === "spine" ? [] : [index]);
  return {
    open: [{ body: 1, root: false, coordinates: Int32Array.from(legs) }],
    needed: timed.staging.statements.flatMap(({ statement }, i) => statement.type === "relation" ? [i] : []),
  };
}

test("a fixed centre keeps its edge and velocity residual once without joining weightless limbs", () => {
  const timed = standOnFeet(supportRig());
  const scope = legsAt(timed);
  const plain = pose(timed, undefined, scope);
  assert.deepEqual(plain.widths, [7, 7]);
  const supported = (most: number): Scope => ({
    ...scope,
    masses: [{
      bodies: Int32Array.of(1), centre: [null, null, null], velocity: null, rank: 1,
      edges: [{ normal: { ...zero, x: 1 }, most }],
    }],
  });
  const inside = pose(timed, undefined, supported(0.25));
  assert.deepEqual(inside.widths, plain.widths);
  assert.deepEqual(inside.knot.supported, supported(0.25).masses);
  assert.deepEqual(inside.knot.pose, plain.knot.pose);
  assert.deepEqual(inside.findings, plain.findings);
  for (const most of [0, -0.125]) {
    const edge = pose(timed, undefined, supported(most));
    const restored = pose(timed, inside.saved, supported(most));
    const whole = pose(timed, undefined, supported(most), true);
    assert.deepEqual(edge.widths, [7, 7]);
    assert.deepEqual(whole.widths, [14]);
    assert.deepEqual(edge.requests.map(({ masses }) => masses.length), [1, 0]);
    assert.deepEqual(edge.knot.pose, plain.knot.pose);
    assert.deepEqual(restored.widths, [7], JSON.stringify({
      most, saved: inside.saved[0]?.changes.map(({ unit, components }) =>
        [unit, components?.map((entry) => entry?.answer.stopped)]),
      findings: [inside.findings, restored.findings],
      requests: restored.requests.map(({ near, masses, former }) => ({ near, masses, former })),
      previous: inside.requests[1]?.near, answers: restored.knot.parts.map(({ answers }) => answers),
    }));
    assert.equal(restored.requests[0]!.masses.length, 1);
    assert.deepEqual(restored.knot, edge.knot);
    assert.deepEqual(restored.findings, edge.findings);
    const repeated = pose(timed, restored.saved, supported(most));
    assert.deepEqual(repeated.widths, []);
    assert.deepEqual(repeated.knot, edge.knot);
    assert.deepEqual(edge.knot.pose, whole.knot.pose);
    assert.deepEqual(edge.findings, whole.findings);
    const rows = (knot: ISolvedKnot) => knot.parts.flatMap(({ answers }) =>
      answers.filter(({ part }) => part === "edge"));
    assert.equal(rows(edge.knot).length, 1);
    assert.deepEqual(rows(edge.knot), rows(whole.knot));
    assert.equal(rows(edge.knot)[0]!.outcome.type === "met", most === 0);
  }
  const massAnswers = (knot: ISolvedKnot) => knot.parts.flatMap(({ answers }) =>
    answers.filter(({ statement }) => statement < 0));
  let previous: Saved | undefined;
  for (const x of [0.1, -0.1]) {
    const moving: Scope = {
      ...scope,
      masses: [{ bodies: Int32Array.of(1), centre: [0, null, null], edges: [], velocity: { ...zero, x }, rank: 1 }],
    };
    const fixed = pose(timed, previous, moving);
    const full = pose(timed, undefined, moving, true);
    assert.deepEqual(fixed.widths, previous ? [7] : [7, 7]);
    assert.deepEqual(fixed.requests.map(({ masses }) => masses.length), previous ? [1] : [1, 0]);
    assert.equal(fixed.requests[0]!.masses[0]!.velocity!.x, x);
    assert.deepEqual(fixed.knot.pose, full.knot.pose);
    assert.ok(massAnswers(fixed.knot).length > 0);
    assert.deepEqual(massAnswers(fixed.knot), massAnswers(full.knot));
    assert.deepEqual(fixed.findings, full.findings);
    previous = fixed.saved;
  }
});

test("only the weighted foot answers the centre even when the other foot is requested", () => {
  const rig = supportRig();
  for (const side of ["right", "left"]) {
    const timed = standOnFeet({
      ...rig,
      links: rig.links.map((link) => link.id === side + "Foot"
        ? { ...link, mass: rig.links[0]!.mass }
        : link),
    });
    const scope = legsAt(timed);
    const other = timed.staging.statements.findIndex(({ statement }) =>
      statement.id === (side === "right" ? "left" : "right"));
    assert.ok(other >= 0);
    const result = pose(timed, undefined, {
      ...scope, needed: [other],
      masses: [{ bodies: Int32Array.of(1), centre: [null, 0.5, null], edges: [], velocity: null, rank: 1 }],
    });
    assert.deepEqual(result.widths, [7, 7]);
    const writers = result.requests.filter(({ masses }) => masses.length > 0);
    assert.equal(writers.length, 1);
    const writer = writers[0]!;
    assert.deepEqual(Array.from(writer.part.statements, (index) =>
      writer.staging.statements[index]!.statement.id), [side]);
  }
});

test("all-zero and inferred foot masses keep both branches in the same solve", () => {
  for (const rig of [supportRig({ top: 0, lower: 0 }), supportRig({ unweighed: true, bounds: true })]) {
    const timed = standOnFeet(rig);
    const result = pose(timed, undefined, {
      ...legsAt(timed),
      masses: [{ bodies: Int32Array.of(1), centre: [0, null, null], edges: [], velocity: null, rank: 1 }],
    });
    assert.deepEqual(result.widths, [14]);
    assert.equal(result.requests[0]!.masses.length, 1);
  }
});

test("independent limbs stay separate only inside the measured support edge when both move mass", () => {
  const rig = supportRig();
  const timed = standOnFeet({
    ...rig,
    links: rig.links.map((link) => link.id.endsWith("Foot")
      ? { ...link, mass: rig.links[0]!.mass }
      : link),
  });
  const scope = legsAt(timed);
  const supported = (most: number, rank = 1): Scope => ({
    ...scope,
    masses: [{
      bodies: Int32Array.of(1), centre: [null, null, null], velocity: null, rank,
      edges: [{ normal: { ...zero, x: 1 }, most }],
    }],
  });
  const plain = pose(timed, undefined, scope);
  assert.deepEqual(plain.widths, [7, 7]);
  const inside = pose(timed, undefined, supported(0.25));
  assert.deepEqual(inside.widths, plain.widths);
  assert.deepEqual(inside.knot.supported, supported(0.25).masses);
  assert.deepEqual(inside.knot.pose, plain.knot.pose);
  assert.deepEqual(inside.findings, plain.findings);
  for (const rank of [1, DEFAULT_RANKS.balance]) for (const most of [0, -0.125]) {
    const request = supported(most, rank);
    const edge = pose(timed, inside.saved, request);
    const whole = pose(timed, undefined, request, true);
    assert.deepEqual(edge.widths, [7, 7, 14]);
    assert.equal(edge.knot.supported, undefined);
    assert.deepEqual(edge.knot, whole.knot);
    assert.deepEqual(edge.findings, whole.findings);
    const rows = edge.knot.parts.flatMap(({ answers }) => answers);
    const edges = rows.filter(({ part }) => part === "edge");
    const feet = rows.filter(({ statement }) => scope.needed!.includes(statement));
    assert.equal(edges.length, 1);
    assert.equal(new Set(feet.map(({ statement }) => statement)).size, 2);
    const centre = acceptStaged(massAt(
      timed.passes, timed.staging, edge.knot.pose, request.masses![0]!.bodies,
    )).centre;
    const supportFirst = rank < DEFAULT_RANKS.relation;
    const met = edges[0]!.outcome.type === "met";
    assert.equal(centre.x <= most + TRIAL_SETTING.tolerance.distance, met);
    assert.equal(feet.every(({ outcome }) => outcome.type === "met"), most === 0 || !supportFirst);
    if (supportFirst) assert.ok(met);
    else assert.equal(met, most === 0);
  }
});

test("a shared centre couples both slides before selecting a single target", () => {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "mass", end: atMoment("end"),
    bodies: ["left", "right"].map((id) => placeBody(id, slide(id), {}, true)),
    statements: [
      momentAt("start", 0), momentAt("end", 1),
      ...["left", "right"].map((id) =>
        wishFrame({ id: `raise-${id}`, of: onBody(id, "tip"), hold: { y: 0.5 }, rank: 10 })),
    ],
  });
  const first = timed.staging.statements.findIndex(({ statement }) => statement.id === "raise-left");
  assert.ok(first >= 0);
  const scope: Scope = {
    masses: [{ bodies: Int32Array.of(0, 1), centre: [null, 0.5, null], edges: [], velocity: null, rank: 1 }],
    needed: [first],
  };
  assert.deepEqual(pose(timed, undefined, { needed: [first] }).calls, [[0]]);
  const knot = jointAnswer(timed, 2, scope);
  assert.equal(knot.asked[0]!.statements.length, 2);
  for (const one of knot.pose.bodies)
    near(one.values[0]!, 0.5, TRIAL_SETTING.tolerance.distance, "equal lifts under a common mass");
  const limited = jointAnswer(timed, 2, {
    masses: [{
      bodies: Int32Array.of(0, 1), centre: [null, null, null],
      edges: [{ normal: up, most: 0.25 }], velocity: null, rank: 1,
    }],
    needed: [first],
  });
  for (const one of limited.pose.bodies)
    near(one.values[0]!, 0.25, TRIAL_SETTING.tolerance.distance, "shared support edge");
  const unbounded = pose(timed, undefined, {
    masses: [{
      bodies: Int32Array.of(0, 1), centre: [null, null, null], edges: [], velocity: null, rank: 1,
    }],
  });
  assert.deepEqual(unbounded.calls, [[0], [1]]);
});

test("one way motion dependency closes the intervening chain when support couples both ends", () => {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "chain", end: atMoment("end"),
    bodies: ["first", "middle", "last"].map((id) => placeBody(id, slide(id), {}, true)),
    statements: [
      momentAt("start", 0), momentAt("end", 1),
      wishFrame({ id: "last-step", of: onBody("last", "tip"), around: onBody("middle", "tip"), hold: { y: 0.25 } }),
      wishFrame({ id: "mid-step", of: onBody("middle", "tip"), around: onBody("first", "tip"), hold: { y: 0.25 } }),
      wishFrame({ id: "go", of: onBody("first", "tip"), hold: { y: 0.25 } }),
    ],
  });
  const split = pose(timed);
  assert.deepEqual(split.calls, [[0], [1], [2]]);
  assert.deepEqual(split.knot.asked.map(({ after }) => [...after]), [[], [0], [1]]);
  const together = jointAnswer(timed, 3, {
    masses: [{ bodies: Int32Array.of(0, 2), centre: [null, 0.5, null], edges: [], velocity: null, rank: 1 }],
  });
  assert.deepEqual(together.asked[0]!.after, new Int32Array());
  for (const one of together.pose.bodies)
    near(one.values[0]!, (1 + one.body) * 0.25, TRIAL_SETTING.tolerance.distance, "closed chain");
});

test("a common fixed mass supplies two independent balances without a writable column", () => {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "fixed", end: atMoment("end"),
    bodies: [
      placeBody("left", slide("left"), {}, true), placeBody("right", slide("right"), {}, true),
      { ...block("seat"), fixed: true },
    ],
    statements: [
      momentAt("start", 0), momentAt("end", 1),
      wishFrame({ id: "a", of: onBody("left", "tip"), hold: { y: 0.5 } }),
      wishFrame({ id: "b", of: onBody("right", "tip"), hold: { y: -0.5 } }),
    ],
  });
  const scope: Scope = {
    masses: [
      { bodies: Int32Array.of(0, 2), centre: [null, 0.25, null], edges: [], velocity: null, rank: 1 },
      { bodies: Int32Array.of(1, 2), centre: [null, -0.25, null], edges: [], velocity: null, rank: 1 },
    ],
  };
  const answer = pose(timed, undefined, scope);
  assert.deepEqual(answer.calls, [[0], [1]]);
  assert.deepEqual(answer.widths, [1, 1]);
  assert.deepEqual(answer.knot.asked.map(({ after }) => [...after]), [[], []]);
  near(answer.knot.pose.bodies[0]!.values[0]!, 0.5, TRIAL_SETTING.tolerance.distance, "first balance");
  near(answer.knot.pose.bodies[1]!.values[0]!, -0.5, TRIAL_SETTING.tolerance.distance, "second balance");
  assert.deepEqual(answer.knot.pose.bodies[2]!.root, TRIAL_ORIGIN);
});

test("a carried mass moves its holder without counting the holder as another load", () => {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "load", end: atMoment("end"),
    bodies: [placeBody("lift", slide("lift"), {}, true), block("box"),
      placeBody("counter", slide("counter"), {}, true)],
    statements: [
      momentAt("start", 0), momentAt("end", 1),
      {
        id: "carry", type: "relation", meet: "frames", lead: 1,
        a: onBody("lift", "tip"), b: onBody("box"),
        during: spanOf(atMoment("start"), atMoment("end")),
      },
      wishFrame({ id: "raise", of: onBody("counter", "tip"), hold: { y: 0.25 } }),
    ],
  });
  const reduced = pose(timed);
  assert.deepEqual(reduced.calls, [[2]]);
  assert.equal(reduced.knot.carried?.length, 1);
  const scope: Scope = {
    masses: [{ bodies: Int32Array.of(1, 2), centre: [null, 0.5, null], edges: [], velocity: null, rank: 1 }],
  };
  const knot = jointAnswer(timed, 8, scope);
  const problem = stateProblem(pose(timed, undefined, scope).requests[0]!);
  const direct = tryDirect(problem, readState(problem, beginPose(problem)), 20);
  assert.ok(direct.state, "a purely translational common centre is affine even beyond a local turn step");
  assert.ok(direct.state.misses.every(({ most }) => most <= 1));
  const [lift, box, counter] = knot.pose.bodies;
  near(counter!.values[0]!, 0.25, TRIAL_SETTING.tolerance.distance, "counterweight");
  near(box!.root.position.y, 0.75, TRIAL_SETTING.tolerance.distance, "one kilogram payload");
  near(lift!.values[0]!, 0.75, TRIAL_SETTING.tolerance.distance, "holder following the payload");
});

test("an open holder cannot grant correction of a load with a declared root", () => {
  const during = spanOf(atMoment("start"), atMoment("end"));
  for (const allowed of [false, true]) {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "permission", end: atMoment("end"),
      bodies: [placeBody("lift", slide("lift"), {}, true), block("box")],
      statements: [
        momentAt("start", 0), momentAt("end", 1),
        {
          ...baseOf("seat", "box", during, [], {
            root: { in: { type: "world" }, keys: [{ at: atMoment("start"), place: TRIAL_ORIGIN }] },
          }),
          correction: { root: allowed },
        },
        {
          id: "carry", type: "relation", meet: "frames", lead: 1,
          a: onBody("lift", "tip"), b: onBody("box"), during,
        },
        wishFrame({ id: "lift-tip", of: onBody("lift", "tip"), hold: { y: 0.25 } }),
      ],
    });
    const { knot } = pose(timed, undefined, {
      open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
    });
    assert.equal(knot.carried?.some(({ body }) => body === 1) ?? false, allowed);
    if (!allowed) {
      assert.ok(knot.asked.every(({ unknowns }) => unknowns.every(({ body }) => body !== 1)));
      assert.deepEqual(knot.pose.bodies[1]!.root, TRIAL_ORIGIN);
    } else near(knot.pose.bodies[1]!.root.position.y, 0.25, TRIAL_SETTING.tolerance.distance, "free load");
  }
});

test("a closed ring of relative goals shares the displacement in either declaration order", () => {
  for (const ids of [["upper", "lower"], ["lower", "upper"]]) {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "ring", end: atMoment("end"),
      bodies: ids.map((id) => placeBody(id, slide(id), {}, true)),
      statements: [
        momentAt("start", 0), momentAt("end", 1),
        ...ids.map((id, index) => wishFrame({
          id: `offset-${id}`, of: onBody(id, "tip"), around: onBody(ids[1 - index]!, "tip"),
          hold: { y: id === "upper" ? 0.5 : -0.5 },
        })),
      ],
    });
    assert.deepEqual(matrices(pose(timed)), [{ rows: 2, columns: [[0, 0], [1, 0]] }]);
    const knot = jointAnswer(timed, 2);
    const upper = ids.indexOf("upper");
    assert.deepEqual(measureRide(knot.pose.bodies[upper]!.values[0]!),
      measureRide(pose(timed, undefined, {}, true).knot.pose.bodies[upper]!.values[0]!));
    for (const one of knot.pose.bodies)
      near(one.values[0]!, ids[one.body] === "upper" ? 0.25 : -0.25,
        TRIAL_SETTING.tolerance.distance, "equal cost of each slide");
  }
});

test("equal height solutions keep the incoming fold on each independent hinge", () => {
  const hinges = (ids: readonly string[], left: number, right: number) => timeStaging({
    ...TRIAL_SETTING, id: "folds", end: atMoment("end"),
    bodies: ids.map((id) =>
      placeBody(id, drawChain(id, [{ length: 1 }]), {
        values: [{ of: "joint-1", value: id === "left" ? left : right }],
      }, true)),
    statements: [
      momentAt("start", 0), momentAt("end", 1),
      ...ids.map((id) =>
        wishFrame({ id: `height-${id}`, of: onBody(id, "tip"), hold: { y: 0.5 } })),
    ],
  });
  for (const ids of [["left", "right"], ["right", "left"]]) {
    let before: Saved | undefined;
    for (const [left, right] of [[60, -60], [-60, -60], [-60, 60], [60, 60]] as const) {
      const timed = hinges(ids, left, right);
      const answer = pose(timed, before);
      const cold = pose(timed);
      assert.deepEqual(matrices(cold), [0, 1].map((body) => ({ rows: 1, columns: [[body, 0]] })));
      assert.deepEqual(answer.knot, cold.knot);
      const full = pose(timed, undefined, {}, true);
      assert.deepEqual(answer.knot.pose, full.knot.pose);
      assert.deepEqual(answer.knot.parts.flatMap((part) => part.answers), full.knot.parts[0]!.answers);
      assert.deepEqual(answer.findings, full.findings);
      assert.deepEqual(answer.findings, []);
      assert.deepEqual(answer.knot.pose.bodies.map((one) => one.values[0]),
        ids.map((id) => id === "left" ? left : right));
      const tip = timed.staging.statements.find(({ statement }) => statement.id === "height-left")!
        .frames.find((one) => one.type === "fixed" && one.body === ids.indexOf("left"))!;
      const travel = (knot: ISolvedKnot) => acceptStaged(placeFramesIn({
        ...timed, pose: knot.pose, frames: [tip], relations: [],
      }))[0]!.at.position.y;
      assert.deepEqual(measureRide(travel(answer.knot)), measureRide(travel(full.knot)));
      assert.deepEqual(answer.widths, before ? [1] : [1, 1]);
      before = answer.saved;
    }
  }
});

test("real mass edit/undo keeps equal weighRig costs while shifting mass-coupled equilibrium, and real comfort and carried-reach edits shift weighRig through prepareMovement and solveSpan (#8362)", (): void => {
  // 1. Equal-cost real mass edit + undo through real timeStaging (setTimes -> rigWeights -> weighRig):
  //    weighRig reads comfort, coordinate shares, and carried reach — NOT mass.
  const massSlide = (id: string, kg: number): IAutoMovieRig => {
    const base = slide(id);
    return {
      ...base,
      links: base.links.map((link, index) =>
        index === 1 ? { ...link, mass: { mass: kg, centre: zero, moments: { x: kg, y: kg, z: kg }, products: zero } } : link,
      ),
    };
  };
  const makeMassTimed = (rightKg: number): ITimed => timeStaging({
    ...TRIAL_SETTING,
    id: "real-mass-edit-undo",
    end: atMoment("end"),
    bodies: [
      placeBody("left", massSlide("left", 1), {}, true),
      placeBody("right", massSlide("right", rightKg), {}, true),
      placeBody("away", massSlide("away", 1), {}, true),
    ],
    statements: [
      momentAt("start", 0),
      momentAt("end", 1),
      wishFrame({ id: "lift-left", of: onBody("left", "tip"), hold: { y: 0.2 }, rank: 10 }),
      wishFrame({ id: "lift-right", of: onBody("right", "tip"), hold: { y: 0.2 }, rank: 10 }),
      wishFrame({ id: "lift-away", of: onBody("away", "tip"), hold: { y: -0.4 }, rank: 10 }),
    ],
  });
  const mass1 = makeMassTimed(1);
  const mass3 = makeMassTimed(3);
  assert.ok(mass1.weights !== undefined && mass3.weights !== undefined);
  // Real mass change leaves weighRig strictly equal (equal-cost control).
  assert.deepEqual(
    mass3.weights.get(mass3.staging.bodies[1]!.rig),
    mass1.weights.get(mass1.staging.bodies[1]!.rig),
  );
  assert.deepEqual(
    weighRig(mass3.staging.bodies[1]!.rig),
    weighRig(mass1.staging.bodies[1]!.rig),
  );
  const massScope: Scope = {
    masses: [{ bodies: Int32Array.of(0, 1), centre: [null, 0.5, null], edges: [], velocity: null, rank: 1 }],
  };
  const massCold1 = pose(mass1, undefined, massScope);
  const massCold3 = pose(mass3, undefined, massScope);
  const massWarm3 = pose(mass3, massCold1.saved, massScope);
  assert.deepEqual(massWarm3.calls, [[0, 1]], "mass edit must re-solve only the coupled pair and skip unrelated away");
  assert.deepEqual(massWarm3.knot, massCold3.knot);
  assert.deepEqual(massWarm3.findings, massCold3.findings);
  assert.notDeepEqual(
    massWarm3.knot.pose.bodies.slice(0, 2).map((b) => b.values[0]),
    massCold1.knot.pose.bodies.slice(0, 2).map((b) => b.values[0]),
  );
  // Undo back to 1 kg restores exact original cold knot & findings, re-solving only [[0, 1]].
  const massUndo = pose(mass1, massWarm3.saved, massScope);
  assert.deepEqual(massUndo.calls, [[0, 1]]);
  assert.deepEqual(massUndo.knot, massCold1.knot);
  assert.deepEqual(massUndo.findings, massCold1.findings);
  assert.deepEqual(pose(mass1, massUndo.saved, massScope).calls, []);

  // 2. Reachable real carried-reach edit + undo (1.0 m -> 2.0 m -> 1.0 m) through setTimes -> rigWeights ->
  //    weighRig, repeatSolve/recallPoses, prepareMovement, and solveSpan (no synthetic Map replacement).
  const reachArm = (id: string, reachLen: number): IAutoMovieRig =>
    drawChain(
      id,
      [
        {
          length: 0,
          motion: {
            type: "axes",
            axes: [{ id: "slide", motion: "slide", direction: up, range: { least: -2, most: 2 }, rest: 0 }],
          },
        },
        { length: 1 },
      ],
      {
        sites: [
          {
            id: "far",
            surface: { type: "point" },
            on: {
              type: "link",
              id: "link-2",
              frame: { position: { x: 0, y: reachLen, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
            },
          },
        ],
      },
    );
  const makeReachTimed = (reachLen: number): ITimed => timeStaging({
    ...TRIAL_SETTING,
    id: "real-reach-edit-undo",
    end: atMoment("end"),
    bodies: [
      placeBody("arm-1", reachArm("arm-1", reachLen), { values: [{ of: "joint-2", value: 30 }] }, true),
      placeBody("arm-2", reachArm("arm-2", 1), { values: [{ of: "joint-2", value: 30 }] }, true),
    ],
    statements: [
      momentAt("start", 0),
      momentAt("end", 1),
      baseOf("base-1", "arm-1", spanOf(atMoment("start"), atMoment("end")), [
        { at: atMoment("start"), values: [{ of: "joint-1", value: 0 }, { of: "joint-2", value: 30 }] },
        { at: atMoment("end"), values: [{ of: "joint-1", value: 0 }, { of: "joint-2", value: 30 }] },
      ]),
      baseOf("base-2", "arm-2", spanOf(atMoment("start"), atMoment("end")), [
        { at: atMoment("start"), values: [{ of: "joint-1", value: 0 }, { of: "joint-2", value: 30 }] },
        { at: atMoment("end"), values: [{ of: "joint-1", value: 0 }, { of: "joint-2", value: 30 }] },
      ]),
      wishFrame({ id: "lift-1", of: onBody("arm-1", "tip"), hold: { y: 1 } }),
      wishFrame({ id: "lift-2", of: onBody("arm-2", "tip"), hold: { y: 1 } }),
    ],
  });
  const reach1 = makeReachTimed(1);
  const reach2 = makeReachTimed(2);
  const wReach1 = reach1.weights!.get(reach1.staging.bodies[0]!.rig)!;
  const wReach2 = reach2.weights!.get(reach2.staging.bodies[0]!.rig)!;
  near(wReach1.shift, 1, 1e-12, "unit carried reach gives shift = 1");
  near(wReach2.shift, 0.25, 1e-12, "doubled carried reach gives shift = 0.25");
  assert.deepEqual(wReach1.coordinates, Float64Array.of(1, 1));
  assert.deepEqual(wReach2.coordinates, Float64Array.of(0.25, 1));

  // Component reuse & undo via repeatSolve/recallPoses.
  const reachCold1 = pose(reach1);
  const reachCold2 = pose(reach2);
  const reachWarm2 = pose(reach2, reachCold1.saved);
  assert.deepEqual(reachWarm2.calls, [[0]], "reach edit must re-solve only edited arm-1");
  assert.deepEqual(reachWarm2.knot, reachCold2.knot);
  assert.deepEqual(reachWarm2.findings, reachCold2.findings);
  assert.ok(
    reachWarm2.knot.pose.bodies[0]!.values[0]! > reachCold1.knot.pose.bodies[0]!.values[0]! + 1e-3,
    "cheaper shift weight under larger reach must increase slide share",
  );
  assert.deepEqual(reachWarm2.knot.pose.bodies[1]!.values, reachCold1.knot.pose.bodies[1]!.values);
  const reachUndo = pose(reach1, reachWarm2.saved);
  assert.deepEqual(reachUndo.calls, [[0]]);
  assert.deepEqual(reachUndo.knot, reachCold1.knot);
  assert.deepEqual(reachUndo.findings, reachCold1.findings);
  assert.deepEqual(pose(reach1, reachUndo.saved).calls, []);

  // Verify the same real reach edit + undo through prepareMovement + solveSecond and through solveSpan.
  const runViaPrepareAndSpan = (timed: ITimed, stated: () => boolean) => {
    const below = acceptStaged(playMovement(timed, {
      ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
    }));
    const open = timed.staging.bodies.map((one, body) => ({
      body, root: !one.fixed, coordinates: Int32Array.from(one.rig.coordinates.keys()),
    }));
    const prepared = prepareMovement(timed, below, 1);
    const viaPrepared = acceptStaged(solveSecond(timed, {
      ...prepared,
      unit: "prepared-start",
      second: 0,
      pieces: below.pieces,
      open,
      stated,
      solved: [],
    }));
    const statementIndices = timed.staging.statements.flatMap(({ statement }, idx) =>
      statement.type === "goal" || statement.type === "relation" ? [idx] : [],
    );
    const spanWork = acceptStaged(solveSpan(timed, below, {
      span: {
        interval: { start: 0, end: 1 },
        violated: { start: 0, end: 0 },
        violations: new Int32Array(),
        worst: 0,
        seconds: Float64Array.of(0),
        statements: Int32Array.from(statementIndices),
        unknowns: open,
      },
      between: [], knots: [], corrections: [], findings: [], swings: [], halved: [], under: null,
    }, []));
    return { preparedPose: viaPrepared.pose, spanPose: spanWork.knots[0]!.pose };
  };
  const reachFlow1 = runViaPrepareAndSpan(reach1, () => true);
  const reachFlow2 = runViaPrepareAndSpan(reach2, () => true);
  const reachFlowUndo = runViaPrepareAndSpan(makeReachTimed(1), () => true);
  assert.ok(
    reachFlow2.preparedPose.bodies[0]!.values[0]! > reachFlow1.preparedPose.bodies[0]!.values[0]! + 1e-3,
    "prepareMovement must propagate real carried-reach weight shift",
  );
  assert.ok(
    reachFlow2.spanPose.bodies[0]!.values[0]! > reachFlow1.spanPose.bodies[0]!.values[0]! + 1e-3,
    "solveSpan must propagate real carried-reach weight shift",
  );
  assert.deepEqual(reachFlow2.spanPose.bodies[1]!.values, reachFlow1.spanPose.bodies[1]!.values);
  assert.deepEqual(reachFlowUndo.preparedPose.bodies.map((b) => b.values), reachFlow1.preparedPose.bodies.map((b) => b.values));
  assert.deepEqual(reachFlowUndo.spanPose.bodies.map((b) => b.values), reachFlow1.spanPose.bodies.map((b) => b.values));

  // 3. Reachable real comfort edit + undo (joint-1 square comfort 1 -> 9 -> 1) on a redundant 2-hinge arm
  //    through setTimes -> rigWeights -> weighRig, repeatSolve/recallPoses, prepareMovement, and solveSpan.
  const comfortArm = (id: string, baseComfort: number): IAutoMovieRig =>
    drawChain(id, [
      { length: 1, freedom: { comfort: { type: "square", below: baseComfort, above: baseComfort } } },
      { length: 1, freedom: { comfort: { type: "square", below: 1, above: 1 } } },
    ]);
  const makeComfortTimed = (baseComfort: number): ITimed => timeStaging({
    ...TRIAL_SETTING,
    id: "real-comfort-edit-undo",
    end: atMoment("end"),
    bodies: [
      placeBody("arm-1", comfortArm("arm-1", baseComfort), {}, true),
      placeBody("arm-2", comfortArm("arm-2", 1), {}, true),
    ],
    statements: [
      momentAt("start", 0),
      momentAt("end", 1),
      wishFrame({ id: "reach-1", of: onBody("arm-1", "tip"), hold: { z: 0.5 } }),
      wishFrame({ id: "reach-2", of: onBody("arm-2", "tip"), hold: { z: 0.5 } }),
    ],
  });
  const comfort1 = makeComfortTimed(1);
  const comfort9 = makeComfortTimed(9);
  near(comfort1.weights!.get(comfort1.staging.bodies[0]!.rig)!.turn, 1, 1e-12, "equal comfort mean = 1");
  near(comfort9.weights!.get(comfort9.staging.bodies[0]!.rig)!.turn, 5, 1e-12, "raised comfort mean = 5");
  const unstated: Scope = { stated: () => false };
  const comfortCold1 = pose(comfort1, undefined, unstated);
  const comfortCold9 = pose(comfort9, undefined, unstated);
  const comfortWarm9 = pose(comfort9, comfortCold1.saved, unstated);
  assert.deepEqual(comfortWarm9.calls, [[0]], "comfort edit must re-solve only edited arm-1");
  assert.deepEqual(comfortWarm9.knot, comfortCold9.knot);
  assert.deepEqual(comfortWarm9.findings, comfortCold9.findings);
  assert.ok(
    Math.abs(comfortWarm9.knot.pose.bodies[0]!.values[0]!) < Math.abs(comfortCold1.knot.pose.bodies[0]!.values[0]!) - 1,
    "higher joint-1 comfort cost must reduce joint-1 bend",
  );
  assert.ok(
    Math.abs(comfortWarm9.knot.pose.bodies[0]!.values[1]!) > Math.abs(comfortCold1.knot.pose.bodies[0]!.values[1]!) + 1,
    "higher joint-1 comfort cost must increase joint-2 bend",
  );
  assert.deepEqual(comfortWarm9.knot.pose.bodies[1]!.values, comfortCold1.knot.pose.bodies[1]!.values);
  const comfortUndo = pose(comfort1, comfortWarm9.saved, unstated);
  assert.deepEqual(comfortUndo.calls, [[0]]);
  assert.deepEqual(comfortUndo.knot, comfortCold1.knot);
  assert.deepEqual(comfortUndo.findings, comfortCold1.findings);
  assert.deepEqual(pose(comfort1, comfortUndo.saved, unstated).calls, []);

  const comfortFlow1 = runViaPrepareAndSpan(comfort1, () => false);
  const comfortFlow9 = runViaPrepareAndSpan(comfort9, () => false);
  const comfortFlowUndo = runViaPrepareAndSpan(makeComfortTimed(1), () => false);
  assert.ok(
    Math.abs(comfortFlow9.preparedPose.bodies[0]!.values[0]!) < Math.abs(comfortFlow1.preparedPose.bodies[0]!.values[0]!) - 1,
    "prepareMovement must propagate real comfort cost shift",
  );
  assert.deepEqual(comfortFlowUndo.preparedPose.bodies.map((b) => b.values), comfortFlow1.preparedPose.bodies.map((b) => b.values));

  // Through solveSpan (which solves stated departures against weighRig.turn when no target hands off habits),
  // couple two 1-hinge arms via a relative goal beside an independent third arm so raising arm-1's comfort
  // (1 -> 9 -> 1) shifts weighRig(arm-1).turn relative to arm-2 (1:1 -> 9:1 -> 1:1) and shifts the solved split.
  const singleComfortArm = (id: string, comfortCost: number): IAutoMovieRig =>
    drawChain(id, [
      { length: 1, freedom: { comfort: { type: "square", below: comfortCost, above: comfortCost } } },
    ]);
  const makeCoupledComfortTimed = (arm1Comfort: number): ITimed => timeStaging({
    ...TRIAL_SETTING,
    id: "real-comfort-span-edit-undo",
    end: atMoment("end"),
    bodies: [
      placeBody("arm-1", singleComfortArm("arm-1", arm1Comfort), {}, true),
      placeBody("arm-2", singleComfortArm("arm-2", 1), {}, true),
      placeBody("arm-3", singleComfortArm("arm-3", 1), {}, true),
    ],
    statements: [
      momentAt("start", 0),
      momentAt("end", 1),
      {
        type: "relation",
        id: "apart",
        during: spanOf(atMoment("start"), atMoment("end")),
        meet: "frames",
        a: onBody("arm-1", "tip"),
        b: onBody("arm-2", "tip"),
        hold: {
          x: { type: "open" },
          y: { type: "open" },
          z: { type: "held", value: 0.5 },
          turnX: { type: "open" },
          turnY: { type: "open" },
          turnZ: { type: "open" },
        },
      },
      wishFrame({ id: "aside", of: onBody("arm-3", "tip"), hold: { z: 0.25 } }),
    ],
  });
  const coupled1 = makeCoupledComfortTimed(1);
  const coupled9 = makeCoupledComfortTimed(9);
  near(coupled1.weights!.get(coupled1.staging.bodies[0]!.rig)!.turn, 1, 1e-12, "coupled arm-1 turn weight = 1");
  near(coupled9.weights!.get(coupled9.staging.bodies[0]!.rig)!.turn, 9, 1e-12, "coupled arm-1 turn weight = 9");
  const coupledFlow1 = runViaPrepareAndSpan(coupled1, () => true);
  const coupledFlow9 = runViaPrepareAndSpan(coupled9, () => true);
  const coupledFlowUndo = runViaPrepareAndSpan(makeCoupledComfortTimed(1), () => true);
  assert.ok(
    Math.abs(coupledFlow9.preparedPose.bodies[0]!.values[0]!) < Math.abs(coupledFlow1.preparedPose.bodies[0]!.values[0]!) - 5,
    "prepareMovement must shift coupled arm-1 turn share under real comfort edit",
  );
  assert.ok(
    Math.abs(coupledFlow9.spanPose.bodies[0]!.values[0]!) < Math.abs(coupledFlow1.spanPose.bodies[0]!.values[0]!) - 5,
    "solveSpan must propagate real comfort cost shift through weighRig.turn",
  );
  assert.ok(
    Math.abs(coupledFlow9.spanPose.bodies[1]!.values[0]!) > Math.abs(coupledFlow1.spanPose.bodies[1]!.values[0]!) + 5,
    "solveSpan must shift opposing coupled arm-2 share when arm-1 comfort rises",
  );
  assert.deepEqual(coupledFlow9.spanPose.bodies[2]!.values, coupledFlow1.spanPose.bodies[2]!.values);
  assert.deepEqual(coupledFlowUndo.preparedPose.bodies.map((b) => b.values), coupledFlow1.preparedPose.bodies.map((b) => b.values));
  assert.deepEqual(coupledFlowUndo.spanPose.bodies.map((b) => b.values), coupledFlow1.spanPose.bodies.map((b) => b.values));
});
