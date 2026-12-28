import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagingBody,
  IAutoMovieStagingGoal,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { setTimes } from "../schedule-setting/setTimes";
import { acceptStaged } from "../test/acceptStaged";
import { findTargets } from "../target-solving/findTargets";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { IPassState } from "./IPassState";
import { playSteps } from "./playSteps";

/** A hinge that swings a slide, which reaches from 0.6 to 1.1 m. */
function createSlideRig(id: string): IAutoMovieRig {
  const { joints, ...rig }: IAutoMovieRig = createReachRig(id, ["y", "y"], 0.3, 30);
  return {
    ...rig,
    joints: [joints![0]!, {
      ...joints![1]!,
      motion: { type: "axes", axes: [{ id: "reach", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: 0, most: 0.5 }, rest: 0.1 }] },
    }],
  };
}

/** Members of unlike build that all reach 0.8 m from their root. */
const RIGS: readonly (readonly [name: string, create: (id: string) => IAutoMovieRig])[] = [
  ["an arm of two hinges", (id) => createReachRig(id, ["y", "y"], 0.5, 30)],
  ["a neck of three hinges about unlike axes", (id) => createReachRig(id, ["y", "x", "y"], 0.4, 30)],
  ["a slide on a turntable", createSlideRig],
];

/** Two places 0.8 m from the root, level with it and to both sides of it. */
const LEFT: IAutoMovieVector3 = { x: 0.48, y: 0, z: 0.64 };
const RIGHT: IAutoMovieVector3 = { x: -0.48, y: 0, z: 0.64 };

const MOMENTS: readonly IAutoMovieStagingStatement[] = [
  momentAt("start", 0), momentAt("early", 1), momentAt("late", 2), momentAt("end", 3),
];

test("two reached places ask once for more time before any correction at the old seconds", (): void => {
  // Both places leave the elbow bent the same way. Only the shoulder
  // travels between them, through twice the bearing of the first tip.
  const angle = 2 * AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(LEFT.x, LEFT.z));
  const step = acceptStaged(AutoMovieKinematicsEasedStep.shape({
    peak: 0.5, meets: { type: "share", share: 1 },
  }));
  const speed = angle * step.greatest / 1.5;
  const rig = createReachRig("arm", ["y", "y"], 0.5, 30);
  const limited: IAutoMovieRig = {
    ...rig,
    joints: rig.joints!.map((joint, index) => {
      const { motion } = joint;
      assert.equal(motion.type, "axes");
      return {
        ...joint, motion: {
          ...motion, axes: motion.axes.map((axis) => index === 0
            ? { ...axis, speed }
            : { ...axis, range: { least: 0, most: 170 } }),
        },
      };
    }),
  };
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "slower", end: atMoment("late"),
    tolerance: { ...TRIAL_SETTING.tolerance, distance: 0.00001 },
    bodies: [placeBody("arm", limited, {}, true)],
    statements: [
      momentAt("start", 0), momentAt("early", 1),
      { type: "instant", id: "late", bounds: [{ after: atMoment("early"), least: 1 }] },
      reach("arm", "early", 0, LEFT),
      { ...reach("arm", "late", 0, RIGHT), approach: { from: atMoment("early"), pace: { type: "eased", passes: 1 } } },
    ],
  });
  assert.equal(timed.schedule.seconds[1], 2);
  const events: string[] = [];
  const start: IPassState = { durations: [], limits: new Map(), wanted: [], counts: new Map() };
  const result = playSteps({
    ...timed,
    passes: {
      ...timed.passes,
      solvePose: (unit, props) => {
        events.push(props.staging.statements[props.part.statements[0]!]!.statement.id);
        return timed.passes.solvePose(unit, props);
      },
      checkBase: () => assert.fail("A changed clock must precede the first correction."),
    },
  }, start, (state) => {
    events.push("time");
    return setTimes({ passes: timed.passes, staging: timed.staging, reads: timed.reads, ways: [], state });
  });
  assert.equal(result.type, "again");
  assert.deepEqual(events, ["arm-early", "arm-late", "time"]);
  assert.equal([...result.state.limits.values()].flat().length, 1);
  assert.ok(Math.abs(result.timed.schedule.seconds[1]! - 2.5) <= TRIAL_SETTING.tolerance.time);
});

/** Bring the tip of a member to a place beside its own root, `x` metres from the origin. */
function reach(id: string, moment: string, x: number, to: IAutoMovieVector3): IAutoMovieStagingGoal {
  return goalOnPlace(`${id}-${moment}`, atMoment(moment), onBody(id, "tip"), { ...to, x: x + to.x });
}

function stand(id: string, create: (id: string) => IAutoMovieRig, x: number): IAutoMovieStagingBody {
  return placeBody(id, create(id), { place: { ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } } }, true);
}

/** Play a staging that misses nothing, and name each pose that was solved for it by its bodies and its goals. */
function play(bodies: readonly IAutoMovieStagingBody[], statements: readonly IAutoMovieStagingStatement[]): {
  readonly solved: readonly string[];
  readonly approaches: readonly (readonly number[])[];
  readonly destinations: readonly Float64Array[];
  readonly ordered: readonly string[];
  readonly laid: readonly string[];
  readonly checked: readonly (readonly [number, number])[];
  readonly movementOf: (id: string) => readonly Omit<IAutoMovieResolvedPieces, "body">[];
} {
  const timed = timeStaging({ ...TRIAL_SETTING, id: "least", end: atMoment("end"), bodies, statements });
  const solved: string[] = [];
  const laid: string[] = [];
  const approaches: number[][] = [];
  const destinations: Float64Array[] = [];
  const checked: [number, number][] = [];
  const played = playSteps({
    ...timed, passes: {
      ...timed.passes,
      layApproach: (unit, props) => {
        approaches.push([props.start, ...props.targets.map(({ second }) => second)]);
        for (const { pose } of props.targets) destinations.push(pose.bodies[0]!.values.slice());
        return timed.passes.layApproach(unit, props);
      },
      layBase: (unit, props) => {
        laid.push(unit);
        return timed.passes.layBase(unit, props);
      },
      checkBase: (unit, props) => {
        checked.push([props.interval.start, props.interval.end]);
        return timed.passes.checkBase(unit, props);
      },
      solvePose: (unit, asked) => {
        const { part, staging } = asked;
        const goals: readonly string[] = Array.from(part.statements, (number) => staging.statements[number]!.statement.id);
        solved.push(`${part.unknowns.map(({ body }) => staging.bodies[body]!.id).join(" and ")} for ${goals.join(" and ")}`);
        return timed.passes.solvePose(unit, asked);
      },
    },
  }, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
  assert.ok(played.type === "played");
  assert.deepEqual(played.checked.violations, []);
  return {
    solved: [...solved].sort(), ordered: solved, laid, checked, approaches, destinations,
    movementOf: (id) => {
      const number: number = bodies.findIndex((one) => one.id === id);
      return played.movement.pieces.filter(({ body }) => body === number).map(({ body: _, ...piece }) => piece);
    },
  };
}

describe.each(RIGS)("The poses that %s asks for", (_, create): void => {
  const member: IAutoMovieStagingBody = stand("member", create, 0);
  const goals: readonly IAutoMovieStagingGoal[] = [reach("member", "early", 0, LEFT), reach("member", "late", 0, RIGHT)];
  /** Each goal is one moment of the member, and the way between them misses nothing. */
  const ASKED: readonly string[] = ["member for member-early", "member for member-late"];
  let baseline: ReturnType<typeof play> | undefined;
  const original = () => baseline ??= play([member], [...MOMENTS, ...goals]);

  test("are one for each moment with a goal, and none for a base that plays alone", (): void => {
    assert.deepEqual(original().solved, ASKED);
    const swing = baseOf("swing", "member", spanOf(atMoment("start"), atMoment("end")), [
      { at: atMoment("start"), values: [{ of: "h0", axis: "turn", value: 0 }] },
      { at: atMoment("end"), values: [{ of: "h0", axis: "turn", value: 40 }] },
    ]);
    assert.deepEqual(play([member], [...MOMENTS, swing]).solved, []);
  });

  test("and its movement stay the same beside another body, whichever stands first", (): void => {
    const alone = original();
    const other: IAutoMovieStagingBody = stand("other", create, 5);
    const beside: IAutoMovieStagingGoal = reach("other", "late", 5, LEFT);
    for (const [bodies, statements] of [
      [[member, other], [...goals, beside]],
      [[other, member], [beside, ...goals]],
    ] as const) {
      const both = play(bodies, [...MOMENTS, ...statements]);
      assert.deepEqual(both.solved, [...ASKED, "other for other-late"]);
      assert.deepEqual(both.movementOf("member"), alone.movementOf("member"));
    }
  });

  test("and its movement stay the same under other names and in another order of its statements", (): void => {
    const { solved, movementOf } = original();
    const turned = play([member], [...MOMENTS, ...goals].reverse());
    assert.deepEqual(turned.solved, solved);
    assert.deepEqual(turned.movementOf("member"), movementOf("member"));
    // These names sort the other way round.
    const named = play([stand("a", create, 0)], [
      ...MOMENTS, { ...reach("a", "early", 0, LEFT), id: "z" }, { ...reach("a", "late", 0, RIGHT), id: "b" },
    ]);
    assert.deepEqual(named.solved, ["a for b", "a for z"]);
    assert.deepEqual(named.movementOf("a"), movementOf("member"));
  });

  test("are not asked again for a body that goes to it when it is finished", (): void => {
    const alone = original();
    const follower: IAutoMovieStagingBody = stand("follower", create, 1);
    const follows: IAutoMovieStagingGoal = goalOnPlace("follows", atMoment("early"), onBody("follower", "tip"), { x: 0, y: 0, z: 0 });
    assert.ok(follows.aim.type === "frame");
    const pair = play([follower, member], [
      ...MOMENTS, { ...follows, aim: { ...follows.aim, in: onBody("member", "tip") } }, ...goals,
    ]);
    assert.deepEqual(pair.solved, ["follower for follows", ...ASKED]);
    assert.deepEqual(pair.movementOf("member"), alone.movementOf("member"));
  });
});

test("a chain reads its two predecessors in order while a separate arm and a stated base add no work to it", (): void => {
  const create = (id: string) => createReachRig(id, ["y", "y"], 0.5, 30);
  const follows = (id: string, leader: string): IAutoMovieStagingGoal => {
    const goal = reach(id, "early", 0, { x: 0, y: 0, z: 0 });
    assert.equal(goal.aim.type, "frame");
    return { ...goal, aim: { ...goal.aim, in: onBody(leader, "tip") } };
  };
  const chain = [stand("A", create, 0), stand("B", create, 1), stand("D", create, 0)];
  const goals = [reach("A", "early", 0, LEFT), follows("B", "A"), follows("D", "B")];
  const expected = ["A for A-early", "B for B-early", "D for D-early"];
  const alone = play(chain, [...MOMENTS, ...goals]);
  assert.deepEqual(alone.ordered, expected);
  const base = baseOf("turn", "E", spanOf(atMoment("start"), atMoment("end")),
    ["start", "early", "late", "end"].map((key, i) => ({
      at: atMoment(key), values: [{ of: "h0", axis: "turn", value: 10 * i }],
    })));
  const extra = [stand("C", create, 5), stand("E", create, 7)];
  const more = [reach("C", "late", 5, LEFT), base];
  for (const reverse of [false, true]) {
    const all = [...chain, ...extra];
    const asks = [...goals, ...more];
    const both = play(reverse ? all.reverse() : all, [...MOMENTS, ...(reverse ? asks.reverse() : asks)]);
    assert.deepEqual(both.ordered.filter((key) => !key.startsWith("C ")), expected);
    assert.deepEqual(both.solved, [...expected, "C for C-late"].sort());
    assert.deepEqual(both.laid, ["least"]);
    assert.deepEqual(both.checked.at(-1), [0, 3]);
    for (const { id } of chain) assert.deepEqual(both.movementOf(id), alone.movementOf(id));
  }
});

test("a slide on its base needs just the isolated approaches that depart from it", (): void => {
  const rig = createReachRig("slide", ["y"], 0.25, 0);
  const member = placeBody("slide", {
    ...rig,
    joints: [{
      ...rig.joints![0]!,
      motion: { type: "axes", axes: [{
        id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -1, most: 1 }, rest: 0,
      }] },
    }],
  }, {}, true);
  // A second approach with the same local pose can use the first answer.
  // Change only its destination to require a second solve at the same address.
  for (const [count, off, offsets, solves] of [
    [3, [2], [0.125], [2]],
    [64, [16, 48], [0.125, 0.125], [16]],
    [64, [16, 48], [0.125, 0.0625], [16, 48]],
  ] as const) {
    const name = (n: number): string => n === count ? "end" : `at${n}`;
    const moments = Array.from({ length: count + 1 }, (_, i) => momentAt(name(i), i));
    // One cubic in the small case, then a bend at each second. Each
    // departure has time to return before the next request.
    const keys = count === 3 ? [0, 3] : moments.map((_, i) => i);
    const base = baseOf("way", "slide", spanOf(atMoment(name(0)), atMoment("end")),
      keys.map((i) => ({ at: atMoment(name(i)), values: [{ of: "h0", axis: "along", value: (i % 2) / 4 }] })));
    const initial = [...moments, base];
    const read = (played: ReturnType<typeof play>, second: number): number => {
      const piece = played.movementOf("slide").find(({ interval }) => interval.start <= second && second <= interval.end)!;
      return evaluateStagedCurve(piece.coordinates[0], second)[0]!;
    };
    const plain = play([member], initial);
    const displaced = new Map<number, number>(off.map((i, index) => [i, offsets[index]!] as const));
    const points = moments.slice(1).map((_, i) => {
      const x = read(plain, i + 1) + (displaced.get(i + 1) ?? 0);
      return {
        ...reach("slide", name(i + 1), 0, { x, y: 0, z: 0.25 }),
        approach: { from: atMoment(name(i)) },
      };
    });
    const statements = [...initial, ...points];
    const timed = timeStaging({ ...TRIAL_SETTING, id: "least", end: atMoment("end"), bodies: [member], statements });
    assert.equal(findTargets(timed, 0).length, count);
    const result = play([member], statements);
    assert.deepEqual(result.approaches, off.map((i) => [i - 1, i]));
    assert.deepEqual(result.checked.at(-1), [0, count]);
    // Both departures and handovers keep the rate on each side of the base.
    for (const second of off.flatMap((i) => [i - 1, i]))
      for (const side of ["left", "right"] as const) {
        const rate = (played: ReturnType<typeof play>): number => {
          const piece = played.movementOf("slide").find(({ interval: { start, end } }) =>
            side === "left" ? start < second && second <= end : start <= second && second < end);
          const curve = piece?.coordinates[0];
          assert.ok(curve);
          const rates = new Float64Array(1);
          const position = new Float64Array(1);
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, position, rates);
          const offset = played === plain ? 0 : displaced.get(second) ?? 0;
          assert.ok(Math.abs(position[0]! - read(plain, second) - offset) <= TRIAL_SETTING.tolerance.distance);
          return rates[0]!;
        };
        const before = rate(plain);
        if (count === 3) assert.ok(before > 0);
        assert.ok(Math.abs(rate(result) - before) <= 1e-10, `rate at ${second} from the ${side}`);
      }
    const changed: number[] = [];
    for (let i = 1; i <= count; ++i) {
      const difference = read(result, i) - read(plain, i);
      assert.ok(Math.abs(difference - (displaced.get(i) ?? 0)) <= TRIAL_SETTING.tolerance.distance);
      if (Math.abs(read(result, i - 0.5) - read(plain, i - 0.5)) > TRIAL_SETTING.tolerance.distance)
        changed.push(i - 1);
    }
    assert.deepEqual(changed, off.flatMap((i) => [i - 1, i]));
    // Both requested poses reach the writer, even when only the first
    // one reached solvePose. Compare the actual coordinate, not the key.
    assert.equal(result.destinations.length, off.length);
    if (count === 64) {
      const [first, second] = result.destinations;
      assert.equal(first![0] === second![0], offsets[0] === offsets[1]);
      assert.ok(Math.abs(first![0]! - second![0]! - (offsets[0] - offsets[1])) <= TRIAL_SETTING.tolerance.distance);
    }
    assert.deepEqual(result.ordered, solves.map((i) => `slide for slide-${name(i)}`));
  }
});
