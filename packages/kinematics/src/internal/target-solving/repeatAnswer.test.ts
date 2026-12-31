import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type { IAutoMovieResolvedPart, IAutoMovieResolvedPose, IAutoMovieRig, IAutoMovieRigidTransform, IAutoMovieStagingGoal, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { standCurve } from "../curve-writing/standCurve";
import type { ITimed } from "../leg-solving/ITimed";
import { layBase } from "../root-carrying/layBase";
import { BALL_AND_SLIDE_RIG } from "../test/BALL_AND_SLIDE_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { turnBy } from "../test/trial/turnBy";
import type { IPosedTarget } from "./IPosedTarget";
import type { IStartOf } from "./IStartOf";
import { poseTarget } from "./poseTarget";
import { prepareCostComparison } from "./prepareCostComparison";
import { prepareMovement } from "./prepareMovement";
import { repeatAnswer } from "./repeatAnswer";
import { solidsAt } from "./solidsAt";

/** Degrees at which the finger is at its stop. The pad is then 0.1 sin 30 = 0.05 m aside, and 4 mm before the block. */
const STOP: number = 30;
const placed = (x: number, y: number, z: number): IAutoMovieRigidTransform => ({ ...TRIAL_ORIGIN, position: { x, y, z } });
const BLOCK: IAutoMovieRigidTransform = placed(0.124, 0, 0.69);

/** An upper arm `h0` and a hand `h1` with the finger `h2`, each hinge about Y, and a head beside them that bears none of them. */
const CLAW: IAutoMovieRig = ((arm: IAutoMovieRig): IAutoMovieRig => ({
  ...arm,
  links: [...arm.links.slice(0, 3), {
    ...arm.links[3]!, solids: [{ kind: "sphere", id: "pad", material: "steel", radius: 0.02, transform: placed(0, 0, 0.1) }],
  }, { id: "head", mass: null, solids: [] }],
  joints: [
    ...arm.joints!.map((joint) => joint.id !== "h2" || joint.motion.type !== "axes" ? joint : {
      ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, range: { least: 0, most: STOP } })) },
    }),
    { ...arm.joints![0]!, id: "neck", parent: "root", child: "head" },
  ],
}))(createReachRig("claw", ["y", "y", "y"], 0.3, 0));

const CLOSES: IAutoMovieStagingGoal["aim"] = {
  type: "measure", measure: { type: "clearance", a: { bodies: ["claw"], only: [{ body: "claw", part: "h2Link" }] }, b: { bodies: ["block"] } },
  within: { most: 0 }, tolerance: 0.015,
};
/** The place of the tip in the world with the finger at its stop: 0.3 sin 30 aside and 0.6 + 0.3 cos 30 ahead. */
const REACHES: IAutoMovieStagingGoal["aim"] = {
  type: "frame", in: TRIAL_WORLD, frame: onBody("claw", "tip"),
  hold: { x: { type: "held", value: 0.15 }, z: { type: "held", value: 0.8598076211353316 }, turnY: { type: "held", value: STOP } },
};

const stage = (aim: IAutoMovieStagingGoal["aim"], approach?: IAutoMovieStagingGoal["approach"]): ITimed => timeStaging({
  ...TRIAL_SETTING, id: "grips", tolerance: { distance: 0.001, angle: 0.5, time: 0.001 }, end: atMoment("end"),
  bodies: [
    placeBody("claw", CLAW, {}, true),
    placeBody("block", createBlockRig({ id: "block", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, sites: [] }), { place: BLOCK }, true),
  ],
  statements: [
    momentAt("begin", 0), momentAt("closed", 1), momentAt("opens", 2), momentAt("end", 3),
    { type: "meeting", id: "solid", during: spanOf(atMoment("begin")), a: { bodies: ["claw"] }, b: { bodies: ["block"] }, law: { type: "solid", depth: 0 } },
    { type: "goal", id: "holds", when: spanOf(atMoment("closed"), atMoment("opens")), by: [{ body: "claw", of: "h2" }], roots: [], aim, ...(approach && { approach }) },
  ],
});
const numberOf = ({ staging }: ITimed, id: string): number => staging.statements.findIndex(({ statement }) => statement.id === id);
const FINGER: IAutoMovieResolvedPart.IUnknown = { body: 0, root: false, coordinates: Int32Array.of(2) };

test("a clearance answer follows the solved opening of the finger", () => {
  const timed = stage(CLOSES, { from: atMoment("begin") });
  const movement = acceptStaged(layBase(timed));
  const calls: number[] = [];
  const measured: ITimed = { ...timed, passes: {
    ...timed.passes,
    solvePose: (unit, props) => {
      calls.push(props.near.bodies.find(({ body }) => body === 0)!.values[2]!);
      return timed.passes.solvePose(unit, props);
    },
  } };
  const ask = (second: number, angle: number | null, prior: IPosedTarget[] = [], neck = 0) => {
    const opening = angle === null ? [] : [{
      second: 0, asked: [], parts: [],
      pose: { bodies: [
        { body: 0, root: TRIAL_ORIGIN, velocity: null, rates: null, values: Float64Array.of(0, 0, angle, neck) },
        { body: 1, root: BLOCK, velocity: null, rates: null, values: new Float64Array() },
      ] },
    }];
    return acceptStaged(poseTarget(
      measured, movement, { second, statements: [numberOf(timed, "holds")], open: [FINGER], roots: [] },
      prior, opening, [],
    )) ?? assert.fail("The clearance goal opens the finger.");
  };
  const first = ask(1, 0);
  const same = ask(2, 0, [first], 12);
  assert.deepEqual(calls, [0]);
  // Reuse only the finger. The neck keeps the actual preceding pose.
  const cold = ask(2, 0, [], 12);
  assert.deepEqual(calls, [0, 0]);
  assert.deepEqual(same.knot.pose, cold.knot.pose);
  const claw = (target: IPosedTarget) => target.knot.pose.bodies.find(({ body }) => body === 0)!.values;
  assert.equal(claw(same)[2], claw(first)[2]);
  assert.equal(claw(first)[3], 0);
  assert.equal(claw(same)[3], 12);
  for (const [before, after] of [[0, 15], [15, null], [null, 0], [15, 15 + AutoMovieGeometryMath.pow(2, -49)]] as const) {
    const prior = ask(1, before);
    calls.length = 0;
    const current = ask(2, after, [prior]);
    assert.deepEqual(calls, [after ?? 0]);
    const fresh = ask(2, after);
    assert.deepEqual(calls, [after ?? 0, after ?? 0]);
    assert.deepEqual(current.knot, fresh.knot);
    assert.deepEqual(current.near, prior.near);
  }
});

/** Quarter turn about Y, which takes what is ahead of the shoulder to its side. */
const QUARTER: IAutoMovieRigidTransform = { position: TRIAL_ORIGIN.position, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } };
const { prepareCompose } = AutoMovieGeometryRigidTransform;
const CARRIED: IAutoMovieRigidTransform = prepareCompose(placed(1, 0, 0))(prepareCompose(QUARTER)(BLOCK));

test.each([
  { name: "the arm has turned by 90 degrees and moved by 1 m with the block", root: 1, turn: 90, block: CARRIED, taken: true },
  { name: "a joint that does not bear the finger has moved", neck: 40, taken: true },
  { name: "the finger begins where its answer took it", begin: STOP, from: "movement", taken: true },
  { name: "it missed then and begins at its rest again", outcome: "impossible", taken: true },
  { name: "it missed then and begins where it was left", outcome: "impossible", begin: STOP, from: "movement", taken: false },
  { name: "the finger begins at another angle", begin: 10, from: "given", taken: false },
  { name: "the departure changes by less than the angle tolerance", begin: 0.1, taken: false },
  { name: "a small turn of the block changes the relative pose", block: { ...BLOCK, rotation: turnBy("y", 0.1) }, taken: false },
  { name: "the open finger closes on a block that has slipped by 5 mm in the hand", block: placed(0.129, 0, 0.69), taken: false },
  // The gap of 4 mm becomes 9 mm and 24 mm, and the goal allows 15 mm.
  { name: "the block has slipped by 5 mm from the closed finger", begin: STOP, from: "movement", block: placed(0.129, 0, 0.69), taken: true },
  { name: "the block has slipped by 20 mm from the closed finger", begin: STOP, from: "movement", block: placed(0.144, 0, 0.69), taken: false },
  { name: "the block has slipped by 9 mm into the closed finger", begin: STOP, from: "movement", block: placed(0.115, 0, 0.69), taken: false },
  { name: "the hand has turned and the block stayed", turn: 90, taken: false },
  { name: "it wants a place in the world and the arm has turned", aim: REACHES, turn: 90, taken: false },
  { name: "it wants a place in the world and nothing has moved", aim: REACHES, taken: true },
] as const satisfies readonly ICase[])("an answer is taken over or not when $name", (one: ICase): void => {
  const timed: ITimed = stage(one.aim ?? CLOSES);
  const pose = (root: number, values: readonly number[], block: IAutoMovieRigidTransform): IAutoMovieResolvedPose => ({
    bodies: [
      { body: 0, root: placed(root, 0, 0), values: Float64Array.from(values), velocity: null, rates: null },
      { body: 1, root: block, values: new Float64Array(0), velocity: null, rates: null },
    ],
  });
  const holds: number = numberOf(timed, "holds");
  const part: IAutoMovieResolvedPart = { unknowns: [FINGER], statements: Int32Array.of(holds), after: new Int32Array(0) };
  const stood: IAutoMovieResolvedPose = pose(0, [0, 0, STOP, 0], BLOCK);
  const answer: AutoMovieKinematicsPoseSolve.ISolved = {
    pose: { bodies: [stood.bodies[0]!] }, limits: [], rounds: 7, stopped: "settled", eased: true,
    answers: [{
      statement: holds, pair: -1, part: null,
      outcome: one.outcome === undefined
        ? { type: "met", remains: { value: 0, unit: "m" }, by: "samples" }
        : { type: "nearest", remains: { value: 0.004, unit: "m" }, against: [] },
    }],
  };
  const before: IPosedTarget = {
    second: 1, statements: [holds], open: [FINGER], roots: [], laid: [FINGER], near: pose(0, [0, 0, 0, 0], BLOCK), starts: () => "rest",
    knot: { second: 1, pose: stood, asked: [part], parts: [answer] },
  };
  const near: IAutoMovieResolvedPose = pose(one.root ?? 0, [one.turn ?? 0, 0, one.begin ?? 0, one.neck ?? 0], one.block ?? BLOCK);
  const { pieces } = acceptStaged(layBase(timed));
  const found = repeatAnswer(timed, {
    pieces, part, second: 2, near, starts: () => one.from ?? "rest", solids: solidsAt(timed, pieces, [])(2, "right", [FINGER]),
  }, [before]);
  assert.equal(found !== null, one.taken);
  if (found === null) return;
  assert.deepEqual(found.pose.bodies, [{ ...near.bodies[0]!, values: Float64Array.of(one.turn ?? 0, 0, STOP, one.neck ?? 0) }]);
  assert.deepEqual([found.answers, found.rounds], [answer.answers, 0]);
});

test("repeating a finger answer reuses the mesh but checks its present place and gap", () => {
  const source = stage(REACHES).staging.staging;
  const block = createBlockRig({ id: "plate", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, sites: [] });
  const timed = timeStaging({
    ...source,
    bodies: [source.bodies[0]!, placeBody("block", {
      ...block, links: [{ ...block.links[0]!, solids: [{
        kind: "mesh", id: "face", material: "surface", transform: TRIAL_ORIGIN, closed: false,
        positions: Float64Array.of(0, -1, -1, 0, 1, -1, 0, 0, 1), indices: Uint32Array.of(0, 1, 2),
      }] }],
    }, { place: BLOCK }, true)],
  });
  const { pieces } = acceptStaged(layBase(timed));
  const { sameCosts, plan: { repeatReader } } = prepareMovement(timed, { pieces }, 2);
  const rigs = timed.staging.bodies.map(({ rig }) => rig);
  const { bodies: original, first } = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs }));
  let gathers = 0;
  const bodies = { ...original, get trees() { ++gathers; return original.trees; } };
  const holds = numberOf(timed, "holds");
  const part = { unknowns: [FINGER], statements: Int32Array.of(holds), after: new Int32Array() };
  const pose = (angle: number, x: number): IAutoMovieResolvedPose => ({ bodies: [
    { body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0, 0, angle, 0), velocity: null, rates: null },
    { body: 1, root: placed(x, 0, 0.69), values: new Float64Array(), velocity: null, rates: null },
  ] });
  const stood = pose(STOP, BLOCK.position.x);
  const answer: AutoMovieKinematicsPoseSolve.ISolved = {
    pose: { bodies: [stood.bodies[0]!] }, limits: [], rounds: 7, stopped: "settled", eased: true,
    answers: [{ statement: holds, pair: -1, part: null, outcome: { type: "met", remains: { value: 0, unit: "m" }, by: "samples" } }],
  };
  const before: IPosedTarget = {
    second: 1, statements: [holds], open: [FINGER], roots: [], laid: [FINGER], near: pose(0, BLOCK.position.x), starts: () => "rest",
    knot: { second: 1, pose: stood, asked: [part], parts: [answer] },
  };
  const ask = (x: number, gap: number) => {
    const pair = { type: "apart", a: first[0]! + rigs[0]!.coordinates[2]!.link, b: first[1]!, gap } as const;
    return repeatAnswer(timed, {
      pieces, part, second: 2, near: pose(0, x), starts: () => "rest",
      solids: { first, solids: { first, bodies, slack: 0, pairs: [{ pair, statement: null, rank: 0 }] } },
    }, [before], sameCosts, repeatReader);
  };
  // The tip pad ends at x = 0.05 + 0.02. At x = 0.09 the plate leaves only 20 mm.
  assert.equal(ask(0.124, 0.03)?.rounds, 0);
  assert.ok(gathers > 0);
  gathers = 0;
  assert.equal(ask(0.09, 0.03), null);
  assert.equal(ask(0.124, 0.03)?.rounds, 0);
  assert.equal(gathers, 0);
  assert.equal(ask(0.124, 0.06), null);
  assert.ok(gathers > 0);
});

test("a pass from a different source cannot hide an earlier exact answer", () => {
  const timed = stage(REACHES);
  const holds = numberOf(timed, "holds");
  const part = { unknowns: [FINGER], statements: Int32Array.of(holds), after: new Int32Array() };
  const near = {
    bodies: [{ body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0, 0, 0, 0), velocity: null, rates: null }],
  };
  const pose = { bodies: [{ ...near.bodies[0]!, values: Float64Array.of(0, 0, STOP, 0) }] };
  const answer: AutoMovieKinematicsPoseSolve.ISolved = {
    pose, limits: [], rounds: 7, stopped: "settled", eased: true,
    answers: [{ statement: holds, pair: -1, part: null, outcome: { type: "met", remains: { value: 0, unit: "m" }, by: "samples" } }],
  };
  const first: IPosedTarget = {
    second: 1, statements: [holds], open: [FINGER], roots: [], laid: [FINGER], near, starts: () => "rest",
    knot: { second: 1, pose, asked: [part], parts: [answer] },
  };
  const middle: IPosedTarget = { ...first, second: 1.5, starts: () => "given", knot: { ...first.knot, second: 1.5 } };
  const request = { pieces: [], part, second: 2, near, starts: () => "rest" as const, solids: null };
  for (const stopped of ["stalled", "rounds"] as const) {
    const unfinished = { ...first, knot: { ...first.knot, parts: [{ ...answer, stopped }] } };
    assert.equal(repeatAnswer(timed, request, [unfinished]), null);
  }
  for (const degrees of [-0.25, 0.25]) {
    const root = { ...TRIAL_ORIGIN, rotation: turnBy("y", degrees) };
    const rotated = { bodies: [{ ...near.bodies[0]!, root }] };
    const tip = prepareCompose(root)(placed(0.15, 0, 0.8598076211353316));
    assert.ok(Math.abs(tip.position.x - 0.15) > 0.0037);
    const nearest: AutoMovieKinematicsPoseSolve.ISolved = {
      ...answer, answers: [{
        ...answer.answers[0]!, outcome: { type: "nearest", remains: { value: 0.004, unit: "m" }, against: [] },
      }],
    };
    const stricter = stage({ ...REACHES, tolerance: { distance: 0.0005, angle: 0.5 } });
    for (const trial of [timed, stricter]) for (const previous of [answer, nearest]) {
      const prior = { ...first, knot: { ...first.knot, parts: [previous] } };
      assert.equal(repeatAnswer(trial, { ...request, near: rotated }, [prior]), null);
      const reused = repeatAnswer(trial, request, [prior]);
      assert.equal(reused?.answers, previous.answers);
      assert.equal(reused?.rounds, 0);
    }
  }
  assert.equal(repeatAnswer(timed, request, [middle]), null);
  for (const order of [[first, middle], [middle, first]])
    assert.deepEqual(repeatAnswer(timed, request, order), { ...answer, rounds: 0 });
  const changed = { ...first, near: { bodies: [{ ...near.bodies[0]!, values: Float64Array.of(0, 0, 0.01, 0) }] } };
  assert.equal(repeatAnswer(timed, request, [changed, middle]), null);
});

test("the last base at a shared end determines only its own joint cost", () => {
  const original = stage(REACHES).staging.staging;
  const cost = (id: string, from: string, to: string, value: number) => ({
    ...baseOf(id, "claw", spanOf(atMoment(from), atMoment(to)), [
      { at: atMoment(from), values: [{ of: "neck", axis: "turn", value: 0 }] },
    ]),
    correction: { costs: [{ coordinate: { body: "claw", of: "h2" }, cost: value }] },
  });
  const timed = timeStaging({
    ...original, statements: [
      ...original.statements, cost("first", "begin", "closed", 2),
      cost("middle", "closed", "opens", 2), cost("last", "opens", "end", 4),
    ],
  });
  const same = prepareCostComparison(timed);
  assert.equal(same(0, FINGER.coordinates, 0, 1.5), true);
  assert.equal(same(0, FINGER.coordinates, 1.5, 2), false);
  assert.equal(same(0, FINGER.coordinates, 2, 3), true);
  assert.equal(same(0, Int32Array.of(0), 2, 0), true);
  assert.equal(same(0, Int32Array.of(0, 2), 2, 0), false);
});

test.each(["range", "ball", "latch"] as const)("a repeated joint answer checks the rest of its %s", (kind) => {
  const arm = createReachRig("arm", ["x", "y"], 0.3, 0);
  const rig: IAutoMovieRig = kind === "ball" ? BALL_AND_SLIDE_RIG : kind === "latch"
    ? { ...arm, couplings: [{
        type: "latch", id: "catch", locked: { of: "h1" }, by: { of: "h0" }, free: { least: -10, most: 10 },
      }] }
    : { ...arm, joints: arm.joints!.map((joint) => joint.id !== "h1" || joint.motion.type !== "axes" ? joint : ({
        ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({
          ...axis, rangeBy: { coordinate: { of: "h0" }, rows: [
            { at: -170, least: -170, most: 170 }, { at: 0, least: -170, most: 170 }, { at: 170, least: -170, most: 0 },
          ] },
        })) },
      })) };
  const of = kind === "ball" ? "neck" : "h1";
  const axis = kind === "ball" ? "x" : "turn";
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "limited", end: atMoment("end"),
    bodies: [placeBody("arm", rig, {}, true)],
    statements: [
      momentAt("start", 0), momentAt("first", 1), momentAt("end", 2),
      goalOnValue({ id: "bend", at: atMoment("first"), body: "arm", of, axis, value: 90, spread: 0 }),
    ],
  });
  const coordinates = timed.staging.bodies[0]!.rig.coordinates;
  const joint = coordinates.findIndex((one) => one.of === of && one.axis === axis);
  const other = coordinates.findIndex((one) => kind === "ball" ? one.of === of && one.axis === "y" : one.of === "h0");
  assert.ok(joint >= 0 && other >= 0);
  const move = acceptStaged(layBase(timed));
  const target = acceptStaged(poseTarget(timed, move, {
    second: 1, statements: [numberOf(timed, "bend")], roots: [],
    open: [{ body: 0, root: false, coordinates: Int32Array.of(joint) }],
  }, [], [], []))!;
  const part = target.knot.asked[0]!;
  assert.deepEqual(Array.from(part.unknowns[0]!.coordinates), [joint]);
  const again = (value: number) => {
    const initial = target.near.bodies[0]!;
    const values = initial.values.slice();
    values[other] = value;
    return repeatAnswer(timed, {
      pieces: move.pieces, part, second: 2, near: { bodies: [{ ...initial, values }] },
      starts: target.starts, solids: null,
    }, [target]);
  };
  const same = again(0);
  if (kind === "latch") assert.equal(same, null);
  else {
    assert.ok(same);
    assert.equal(same.rounds, 0);
    assert.equal(same.pose.bodies[0]!.values[joint], 90);
  }
  assert.equal(again(170), null);
  assert.deepEqual(again(0), same);
});

test("a repeated joint answer respects a new local correction cost", () => {
  const original = stage(REACHES).staging.staging;
  for (const joint of ["h0", "h2"]) {
    const timed = timeStaging({
      ...original, statements: [
        ...original.statements,
        {
          ...baseOf("cost", "claw", spanOf(atMoment("opens")), [
            { at: atMoment("opens"), values: [{ of: "neck", axis: "turn", value: 0 }] },
          ]),
          correction: { costs: [{ coordinate: { body: "claw", of: joint }, cost: 4 }] },
        },
      ],
    });
    const statement = numberOf(timed, "holds");
    const movement = acceptStaged(layBase(timed));
    const target = acceptStaged(poseTarget(timed, movement, {
      second: 1, statements: [statement], open: [FINGER], roots: [],
    }, [], [], []))!;
    const part = target.knot.asked[0]!;
    const answer = repeatAnswer(timed, {
      pieces: movement.pieces, part, second: 2, near: target.near,
      starts: target.starts, solids: null,
    }, [target]);
    assert.equal(answer !== null, joint === "h0");
    if (answer) assert.deepEqual(answer.answers, target.knot.parts[0]!.answers);
  }
});

interface ICase {
  readonly name: string;
  readonly aim?: IAutoMovieStagingGoal["aim"];
  /** Metres of the shoulder along X. */
  readonly root?: number;
  readonly turn?: number;
  readonly neck?: number;
  readonly block?: IAutoMovieRigidTransform;
  readonly begin?: number;
  readonly from?: ReturnType<IStartOf>;
  readonly outcome?: "impossible";
  readonly taken: boolean;
}

test.each([
  { name: "asks the same", value: 0.15, asked: 1 },
  { name: "asks for another place", value: 0.1, asked: 2 },
])("a wish of a later pass that $name is solved $asked times in all", ({ value, asked: times }): void => {
  const wish = (id: string, at: string, from: string, aim: IAutoMovieStagingGoal["aim"]): IAutoMovieStagingGoal =>
    ({ type: "goal", id, when: { type: "moment", at: atMoment(at) }, approach: { from: atMoment(from) }, by: [{ body: "claw", of: "h2" }], roots: [], aim });
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "passes", tolerance: { distance: 0.001, angle: 0.5, time: 0.001 }, end: atMoment("end"),
    bodies: [placeBody("claw", CLAW, {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("first", 1), momentAt("second", 2), momentAt("end", 3),
      wish("reaches", "first", "begin", REACHES), wish("reachesAgain", "second", "first", { ...REACHES, hold: { ...REACHES.hold, x: { type: "held", value } } }),
    ],
  });
  let asked: number = 0;
  const counted: ITimed = { ...timed, passes: { ...timed.passes, solvePose: (unit, request) => {
    asked += 1;
    return timed.passes.solvePose(unit, request);
  } } };
  const movement = acceptStaged(layBase(timed));
  const ask = (second: number, id: string, posed: readonly IPosedTarget[]): IPosedTarget => acceptStaged(poseTarget(
    counted, movement, { second, statements: [numberOf(timed, id)], open: [FINGER], roots: [] }, posed, posed.map(({ knot }) => knot), [],
  )) ?? assert.fail("The goal opens the finger.");
  const first: IPosedTarget = ask(1, "reaches", []);
  const later: IPosedTarget = ask(2, "reachesAgain", [first]);
  assert.equal(asked, times);
  assert.deepEqual([...new Set(later.knot.parts.flatMap(({ answers }) => answers.map(({ statement }) => statement)))], [numberOf(timed, "reachesAgain")]);
  if (times === 1) assert.deepEqual(later.knot.pose.bodies[0]!.values, first.knot.pose.bodies[0]!.values);
  // Without the pass before it the wish gets the same pose and the same answers.
  const alone: IPosedTarget = ask(2, "reachesAgain", []);
  assert.deepEqual(later.knot.pose, alone.knot.pose);
  assert.deepEqual(later.knot.parts.map(({ answers }) => answers), alone.knot.parts.map(({ answers }) => answers));
});

test.each([
  { name: "when the hand moves with its block", slips: 0 },
  { name: "when the block slips by 3 mm, which its gap allows", slips: 0.003 },
])("a finger that stops 4 mm before a block is asked once $name", ({ slips }): void => {
  const timed: ITimed = stage(CLOSES);
  let asked: number = 0;
  const counted: ITimed = {
    ...timed, passes: {
      ...timed.passes, solvePose: (unit, request) => {
        asked += 1;
        return timed.passes.solvePose(unit, request);
      },
    },
  };
  const { pieces, added } = acceptStaged(layBase(timed));
  const moved = (by: IAutoMovieVector3, aside: number): typeof pieces => pieces.map((one) => {
    const at: IAutoMovieVector3 = one.body === 0 ? TRIAL_ORIGIN.position : BLOCK.position;
    return { ...one, place: standCurve("place", [at.x + by.x + (one.body === 0 ? 0 : aside), at.y + by.y, at.z + by.z], one.interval) };
  });
  const ask = (second: number, movement: typeof pieces, posed: readonly IPosedTarget[]): IPosedTarget => acceptStaged(poseTarget(
    counted, { pieces: movement, added }, { second, statements: [numberOf(timed, "holds")], open: [FINGER], roots: [] }, posed, posed.map(({ knot }) => knot), [],
  )) ?? assert.fail("The goal opens the finger.");
  const first: IPosedTarget = ask(1, pieces, []);
  const angleOf = ({ knot }: IPosedTarget): number => knot.pose.bodies[0]!.values[2]!;
  assert.ok(Math.abs(angleOf(first) - STOP) <= 0.5, `the finger stops at ${angleOf(first)}`);
  // The movement keeps the finger where the first target led it.
  const kept = moved({ x: 1, y: 0, z: 0 }, slips).map((one) => (one.body === 0
    ? { ...one, coordinates: one.coordinates.map((curve, index) => (index === 2 ? standCurve("scalar", [angleOf(first)], one.interval) : curve)) }
    : one));
  assert.equal(angleOf(ask(2, kept, [first])), angleOf(first));
  assert.equal(asked, 1);
});

test("repeatAnswer reuses a fixed world goal or standing frames relation when an independent limb moves, and invalidates on ancestor, root, rolled, or curved changes", (): void => {
  // 1. World goal REACHES: moving independent neck (coordinate 3) reuses h2; moving ancestor h0 or root invalidates.
  const goalTimed = stage(REACHES);
  const goalStatement = numberOf(goalTimed, "holds");
  const goalPart: IAutoMovieResolvedPart = {
    unknowns: [FINGER],
    statements: Int32Array.of(goalStatement),
    after: new Int32Array(0),
  };
  const makePose = (rootX: number, values: readonly number[]): IAutoMovieResolvedPose => ({
    bodies: [
      { body: 0, root: placed(rootX, 0, 0), values: Float64Array.from(values), velocity: null, rates: null },
      { body: 1, root: BLOCK, values: new Float64Array(0), velocity: null, rates: null },
    ],
  });
  const stood = makePose(0, [0, 0, STOP, 0]);
  const settled: AutoMovieKinematicsPoseSolve.ISolved = {
    pose: { bodies: [stood.bodies[0]!] },
    limits: [],
    rounds: 5,
    stopped: "settled",
    eased: true,
    answers: [{ statement: goalStatement, pair: -1, part: null, outcome: { type: "met", remains: { value: 0, unit: "m" }, by: "samples" } }],
  };
  const priorGoal: IPosedTarget = {
    second: 0,
    statements: [goalStatement],
    open: [FINGER],
    roots: [],
    laid: [FINGER],
    near: makePose(0, [0, 0, 0, 0]),
    starts: () => "rest",
    knot: { second: 0, pose: stood, asked: [goalPart], parts: [settled] },
  };
  const goalPieces = acceptStaged(layBase(goalTimed)).pieces;
  const neckMoved = repeatAnswer(
    goalTimed,
    { pieces: goalPieces, part: goalPart, second: 0.2, near: makePose(0, [0, 0, 0, 45]), starts: () => "rest", solids: null },
    [priorGoal],
  );
  assert.ok(neckMoved !== null, "moving independent neck must reuse world goal answer");
  assert.equal(neckMoved.rounds, 0);
  assert.equal(neckMoved.pose.bodies[0]!.values[2], STOP);
  assert.equal(neckMoved.pose.bodies[0]!.values[3], 45);
  assert.equal(
    repeatAnswer(
      goalTimed,
      { pieces: goalPieces, part: goalPart, second: 0.2, near: makePose(0, [10, 0, 0, 0]), starts: () => "rest", solids: null },
      [priorGoal],
    ),
    null,
    "moving ancestor h0 must invalidate",
  );
  assert.equal(
    repeatAnswer(
      goalTimed,
      { pieces: goalPieces, part: goalPart, second: 0.2, near: makePose(0.2, [0, 0, 0, 0]), starts: () => "rest", solids: null },
      [priorGoal],
    ),
    null,
    "moving root must invalidate",
  );

  // 2. Standing frames relation solved once across 0 -> 0.2 s while independent neck moves; rolled (surfaces) and curved relations invalidate.
  const blockWithSite = createBlockRig({
    id: "block",
    half: { x: 0.05, y: 0.05, z: 0.05 },
    mass: null,
    sites: [{ id: "face", frame: TRIAL_ORIGIN }],
  });
  for (const variant of ["standing", "surfaces", "curved"] as const) {
    const relTimed = timeStaging({
      ...TRIAL_SETTING,
      id: `rel-${variant}`,
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
      end: atMoment("end"),
      bodies: [
        placeBody("claw", CLAW, {}, true),
        ...(variant === "surfaces" ? [placeBody("block", blockWithSite, { place: BLOCK }, true)] : []),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("mid", 0.2),
        momentAt("end", 1),
        {
          type: "relation",
          id: "pin",
          during: spanOf(atMoment("begin"), atMoment("end")),
          a: variant === "surfaces" ? onBody("block", "face") : TRIAL_WORLD,
          b: onBody("claw", "tip"),
          meet: variant === "surfaces" ? "surfaces" : "frames",
          hold: {
            x: variant === "curved"
              ? {
                  type: "held",
                  value: {
                    keys: [
                      { at: atMoment("begin"), value: 0.15 },
                      { at: atMoment("end"), value: 0.2 },
                    ],
                  },
                }
              : { type: "held", value: 0.15 },
            z: { type: "held", value: 0.8598076211353316 },
            turnY: { type: "held", value: STOP },
          },
        },
      ],
    });
    const relIndex = numberOf(relTimed, "pin");
    const relPart: IAutoMovieResolvedPart = {
      unknowns: [FINGER],
      statements: Int32Array.of(relIndex),
      after: new Int32Array(0),
    };
    const relBodies = (neck: number, finger: number): IAutoMovieResolvedPose["bodies"] => [
      { body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0, 0, finger, neck), velocity: null, rates: null },
      ...(variant === "surfaces" ? [{ body: 1, root: BLOCK, values: new Float64Array(0), velocity: null, rates: null }] : []),
    ];
    const relStood: IAutoMovieResolvedPose = { bodies: relBodies(0, STOP) };
    const relSettled: AutoMovieKinematicsPoseSolve.ISolved = {
      pose: { bodies: [relStood.bodies[0]!] },
      limits: [],
      rounds: 4,
      stopped: "settled",
      eased: true,
      answers: [{ statement: relIndex, pair: -1, part: null, outcome: { type: "met", remains: { value: 0, unit: "m" }, by: "samples" } }],
    };
    const relBefore: IPosedTarget = {
      second: 0,
      statements: [relIndex],
      open: [FINGER],
      roots: [],
      laid: [FINGER],
      near: { bodies: relBodies(0, 0) },
      starts: () => "rest",
      knot: { second: 0, pose: relStood, asked: [relPart], parts: [relSettled] },
    };
    const relNext = repeatAnswer(
      relTimed,
      {
        pieces: acceptStaged(layBase(relTimed)).pieces,
        part: relPart,
        second: 0.2,
        near: { bodies: relBodies(35, 0) },
        starts: () => "rest",
        solids: null,
      },
      [relBefore],
    );
    if (variant === "standing") {
      assert.ok(relNext !== null, "standing frames relation must reuse when only independent neck moves");
      assert.equal(relNext.rounds, 0);
      assert.equal(relNext.pose.bodies[0]!.values[2], STOP);
      assert.equal(relNext.pose.bodies[0]!.values[3], 35);
    } else {
      assert.equal(relNext, null, `${variant} relation must invalidate reuse`);
    }
  }
});
