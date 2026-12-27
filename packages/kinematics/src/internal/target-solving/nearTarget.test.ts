import type { IAutoMovieFrameReference, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { playMovement } from "../leg-solving/playMovement";
import { layBase } from "../root-carrying/layBase";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { solveSpan } from "../span-correcting/solveSpan";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { nearTarget } from "./nearTarget";
import { poseTarget } from "./poseTarget";
import { solveSecond } from "./solveSecond";

test("a target keeps an earlier joint pose until a curve takes over", (): void => {
  withTimed({
    ...TRIAL_SETTING, id: "arm", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["x", "y", "x", "y"], 1, 0), {}, true)],
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  }, (timed) => {
    const interval = { start: 0, end: 1 };
    const piece = {
      body: 0, interval, holder: -1,
      place: standCurve("place", [0, 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      coordinates: [null, null, standCurve("scalar", [15], interval), null],
      still: Float64Array.of(0, 0, 0, 25),
    };
    const target = {
      second: 0.75, statements: [], roots: [],
      open: [{ body: 0, root: false, coordinates: Int32Array.of(1) }],
    };
    const initial = nearTarget(timed, [piece], target, () => false, () => false, []);
    assert.ok(initial.success);
    const earlier = { ...initial.value.bodies[0]!, values: Float64Array.of(-10, 30, 45, 60) };
    const result = nearTarget(timed, [piece], target, () => false, (_, axis) => axis === 3, [
      { second: 0.4, pose: { bodies: [earlier] }, parts: [], asked: [] },
    ]);
    assert.ok(result.success);
    // Unwritten pose, open hinge, laid curve and earlier base, respectively.
    assert.deepEqual(Array.from(result.value.bodies[0]!.values), [-10, 0, 15, 25]);
  });
});

test("a root starts from the same place for a past tip and its fixed world point", (): void => {
  const tip = onBody("arm", "tip");
  const held: IAutoMovieFrameReference = { type: "held", frame: tip, at: atMoment("begin") };
  const fixed: IAutoMovieFrameReference = {
    type: "offset", from: TRIAL_WORLD,
    by: { position: { x: 0, y: 0, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const placed = startAt(fixed);
  assert.deepEqual(placed, { x: 0, y: 3, z: 1 });
  // Neither the current tip nor a pose yet to come can place its own root.
  const live = { x: 2, y: 3, z: 4 };
  assert.deepEqual(startAt(tip), live);
  for (const at of ["target", "end"])
    assert.deepEqual(startAt({ type: "held", frame: tip, at: atMoment(at) }, 2), live);
  assert.deepEqual(startAt(held), placed);
  assert.deepEqual(startAt(held, 2), placed);

  function startAt(reference: IAutoMovieFrameReference, end = 1): IAutoMovieVector3 {
    return withTimed({
      ...TRIAL_SETTING, id: "return", end: atMoment("end"),
      bodies: [placeBody("arm", createReachRig("arm", ["x"], 1, 0))],
      statements: [
        momentAt("begin", 0), ...(end > 1 ? [momentAt("target", 1)] : []), momentAt("end", end),
        {
          type: "goal", id: "over", when: { type: "moment", at: atMoment(end > 1 ? "target" : "end") },
          aim: { type: "frame", in: reference, frame: onBody("arm"), hold: { y: { type: "open" } } },
        },
      ],
    }, (timed) => {
      const interval = { start: 0, end };
      const piece = {
        body: 0, interval, holder: -1,
        place: lineCurve("place", 0, end, [0, 0, 0], [2 * end, 3 * end, 4 * end]),
        attitude: standCurve("attitude", [0, 0, 0, 1], interval),
        coordinates: [null], still: Float64Array.of(0),
      };
      const target = { second: 1, statements: [end > 1 ? 3 : 2], roots: [0], open: [{ body: 0, root: true, coordinates: new Int32Array(0) }] };
      const result = nearTarget(timed, [piece], target, () => false, () => false, []);
      assert.ok(result.success);
      return result.value.bodies[0]!.root.position;
    });
  }
});

test("a wish for the turn of a site beside the root turns the root about its own place", (): void => {
  const beside = { ...TRIAL_ORIGIN, position: { x: 0.5, y: 0, z: 0 } };
  const open = { type: "open" } as const;
  withTimed({
    ...TRIAL_SETTING, id: "turned", end: atMoment("end"),
    bodies: [placeBody("block", createBlockRig({ id: "block", half: { x: 0.5, y: 0.1, z: 0.1 }, mass: 1, sites: [{ id: "side", frame: beside }] }))],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      {
        type: "goal", id: "turns", when: { type: "moment", at: atMoment("end") },
        aim: {
          type: "frame", in: { type: "offset", from: TRIAL_WORLD, by: { ...TRIAL_ORIGIN, rotation: turnBy("z", 90) } }, frame: onBody("block", "side"),
          hold: { x: open, y: open, z: open },
        },
      },
    ],
  }, (timed): void => {
    const target = { second: 1, statements: [2], roots: [0], open: [{ body: 0, root: true, coordinates: new Int32Array(0) }] };
    const { root } = acceptStaged(nearTarget(timed, acceptStaged(layBase(timed)).pieces, target, () => false, () => false, [])).bodies[0]!;
    assert.deepEqual(root.position, TRIAL_ORIGIN.position);
    assert.ok(Math.abs(root.rotation.z - turnBy("z", 90).z) <= 1e-12, JSON.stringify(root));
  });
});

// At zero degrees the two centres coincide. The outer pad can approach
// the stop from either side, but no continuous turn can pass through zero.
test.each([-1, 1])("a single clearance target keeps a feasible opening on side %d", (side) => {
  const initial = side * 45;
  const failures: string[] = [];
  for (const explicit of [false, true]) {
    const timed = padAndStop(side, explicit);
    const movement = acceptStaged(playMovement(timed, {
      ...acceptStaged(layBase(timed)), corrections: [], masses: [], led: [],
    }));
    const question = (id: string, second: number) => ({
      second, roots: [], open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
      statements: [timed.staging.statements.findIndex(({ statement }) => statement.id === id)],
    });
    const opening = question("open", 0);
    const near = acceptStaged(nearTarget(timed, movement.pieces, opening, () => false, () => false, []));
    const begin = acceptStaged(poseTarget(timed, movement, opening, [], [], []))!;
    const target = acceptStaged(poseTarget(timed, movement, question("meet", 1), [], [begin.knot], []))!;
    const start = begin.knot.pose.bodies[0]!.values[0]!;
    const finish = target.knot.pose.bodies[0]!.values[0]!;
    // In both directions sin(11 deg) < 0.2 < sin(12 deg).
    const rotation = turnBy("y", finish);
    const offset = 2 * rotation.y * rotation.w;
    if (!(start === initial && side * finish >= 11 && side * finish <= 12 && Math.abs(side * offset - 0.2) <= 0.001))
      failures.push(JSON.stringify({
        explicit, initial, near: near.bodies[0]!.values[0], start, finish, offset, kept: target.knot.kept?.length ?? 0,
        answers: target.knot.parts.flatMap((part) => part.answers.map(({ outcome }) => outcome.type)),
      }));
  }
  assert.deepEqual(failures, []);
});

test.each([-1, 1])("a solved approach is reusable only from the same side of a stop at %d", (side) => {
  const timed = padAndStop(side, false);
  const initial = acceptStaged(playMovement(timed, {
    ...acceptStaged(layBase(timed)), corrections: [], masses: [], led: [],
  }));
  const open = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
  const statement = timed.staging.statements.findIndex(({ statement }) => statement.id === "meet");
  const ask = { second: 1, roots: [], open, statements: [statement] };
  const from = (angle: number): ISolvedKnot => ({
    second: 0, asked: [], parts: [],
    pose: { bodies: [{
      body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(angle), rates: Float64Array.of(0),
      velocity: { linear: TRIAL_ORIGIN.position, angular: TRIAL_ORIGIN.position },
    }] },
  });
  const solve = (angle: number) => acceptStaged(poseTarget(timed, initial, ask, [], [from(angle)], []))!;
  const target = solve(45 * side);
  const pieces = initial.pieces.map((one) => one.body === 0
    ? { ...one, still: target.knot.pose.bodies[0]!.values }
    : one);
  const order = (knot: ISolvedKnot) => knot.parts.flatMap(({ answers }) =>
    answers.map(({ statement, outcome }) => [statement, outcome.type]));
  const readings = [];
  for (const angle of [45 * side, -45 * side]) {
    const fresh = solve(angle);
    const opening = from(angle);
    const directed = acceptStaged(solveSecond(timed, {
      unit: "opening", second: 1, pieces: initial.pieces, open,
      stated: () => false, solved: [opening], needed: [statement],
      near: {
        bodies: fresh.near.bodies.map((one) => one.body === 0
          ? { ...one, values: opening.pose.bodies[0]!.values } : one),
      },
    }));
    const reached = directed.pose.bodies[0]!.values[0]!;
    let solves = 0;
    const result = acceptStaged(solveSpan({
      ...timed, passes: { ...timed.passes, solvePose: (...args) => {
        ++solves;
        return timed.passes.solvePose(...args);
      } },
    }, { ...initial, pieces }, {
      span: {
        interval: { start: 0, end: 1 }, violated: { start: 1, end: 1 },
        violations: new Int32Array(), statements: Int32Array.of(statement), worst: 1,
        seconds: Float64Array.of(0, 1), unknowns: open,
      },
      between: [], knots: [from(angle)], corrections: [], swings: [], findings: [], halved: [], under: [],
    }, [target]));
    const replay = result.knots.at(-1)!;
    assert.deepEqual(order(replay), order(fresh.knot));
    const finish = replay.pose.bodies[0]!.values[0]!;
    const next = fresh.knot.pose.bodies[0]!.values[0]!;
    readings.push({ solves, angle, finish, next, reached });
  }
  assert.deepEqual(readings.map(({ solves, angle, finish, next, reached }) => [
    solves, angle * finish > 0, Math.abs(finish - next) <= 1e-6, angle * reached > 0,
  ]), [[0, true, true, true], [1, true, true, true]], JSON.stringify(readings));
});

test.each([-1, 1])("an overlapping entry clears on the side of the next declared turn at %d", (side) => {
  const readings = [];
  for (const start of [-2, 30, 45, "key"] as const) {
    const timed = padAndStop(side, false, start);
    const movement = acceptStaged(playMovement(timed, {
      ...acceptStaged(layBase(timed)), corrections: [], masses: [], led: [],
    }));
    const statements = timed.staging.statements.flatMap(({ statement }, i) =>
      statement.id === "open" || statement.id === "key" ? [i] : []);
    let calls: number = 0;
    let sweeps: number = 0;
    const target = acceptStaged(poseTarget({
      ...timed, passes: {
        ...timed.passes,
        solvePose: (...args) => {
          ++calls;
          return timed.passes.solvePose(...args);
        },
        sweepTree: (props) => {
          ++sweeps;
          return timed.passes.sweepTree(props);
        },
      },
    }, movement, {
      second: 0, statements, roots: [], open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
    }, [], [], []))!;
    const angle = side * target.knot.pose.bodies[0]!.values[0]!;
    const outcomes = target.knot.parts.flatMap(({ answers }) => answers.map(({ outcome }) => outcome.type));
    readings.push({ start, angle, calls, sweeps, outcomes });
  }
  const detail = JSON.stringify(readings);
  for (const { start, angle, calls, sweeps, outcomes } of readings) {
    assert.ok(outcomes.length > 0 && outcomes.every((outcome) => outcome === "met"), detail);
    if (start === -2) {
      // The pad clears the stop when its centre is 0.2 m from the axis.
      // The whole remaining turn to 45 degrees increases this distance.
      assert.ok(angle >= 11 && angle <= 12 && calls <= 2, detail);
      const rotation = turnBy("y", angle);
      assert.ok(2 * rotation.y * rotation.w >= 0.2, detail);
    } else {
      assert.equal(angle, start === "key" ? 25 : start, detail);
      assert.equal(calls, 1, detail);
      assert.equal(sweeps, 0, detail);
    }
  }
});

function padAndStop(side: number, explicit: boolean, depart?: number | "key") {
  const hinge = createReachRig("hinge", ["y"], 1, -side * 30);
  const stop = createBlockRig({ id: "stop", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [] });
  const a = { bodies: ["rod"] };
  const b = { bodies: ["stop"] };
  const initial = side * (typeof depart === "number" ? depart : 45);
  const coordinate = { body: "rod", of: "h0", axis: "turn" };
  const pad = {
    kind: "sphere" as const, id: "pad", material: "steel", radius: 0.1,
    transform: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 1 } },
  };
  return withTimed({
    ...TRIAL_SETTING, id: "arrival", end: atMoment("end"),
    bodies: [
      placeBody("rod", {
        ...hinge, links: [hinge.links[0]!, { ...hinge.links[1]!, solids: [pad] }],
      }, { values: [{ of: "h0", axis: "turn", value: initial }] }, true),
      placeBody("stop", stop, { place: pad.transform }, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      { type: "meeting", id: "safe", a, b, during: spanOf(atMoment("begin")), law: { type: "solid", depth: 0 } },
      ...(depart === "key" ? [{
        type: "keys" as const, id: "key", body: "rod", pace: { type: "keyed" as const },
        keys: [{ at: atMoment("begin"), values: [{ of: "h0", axis: "turn", value: side * 25 }] }],
      }] : []),
      {
        type: "goal", id: "open", when: { type: "moment", at: atMoment("begin") },
        by: [coordinate], aim: explicit
          ? { type: "measure", measure: { type: "coordinate", coordinate }, within: { least: initial, most: initial } }
          : { type: "measure", measure: { type: "clearance", a, b }, within: { least: 0 } },
      },
      depart === undefined ? {
        type: "goal", id: "meet", when: { type: "moment", at: atMoment("end") },
        approach: { from: atMoment("begin") }, by: [coordinate],
        aim: { type: "measure", measure: { type: "clearance", a, b }, within: { most: 0 }, tolerance: 0.001 },
      } : {
        ...goalOnValue({ id: "away", at: atMoment("end"), body: "rod", of: "h0", axis: "turn", value: side * 45, spread: 0 }),
        approach: { from: atMoment("begin") },
      },
    ],
  }, (timed) => timed);
}
