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
  readonly movementOf: (id: string) => readonly Omit<IAutoMovieResolvedPieces, "body">[];
} {
  const timed = timeStaging({ ...TRIAL_SETTING, id: "least", end: atMoment("end"), bodies, statements });
  const solved: string[] = [];
  const played = playSteps({
    ...timed, passes: {
      ...timed.passes,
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
    solved: solved.sort(),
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

  test("are one for each moment with a goal, and none for a base that plays alone", (): void => {
    assert.deepEqual(play([member], [...MOMENTS, ...goals]).solved, ASKED);
    const swing = baseOf("swing", "member", spanOf(atMoment("start"), atMoment("end")), [
      { at: atMoment("start"), values: [{ of: "h0", axis: "turn", value: 0 }] },
      { at: atMoment("end"), values: [{ of: "h0", axis: "turn", value: 40 }] },
    ]);
    assert.deepEqual(play([member], [...MOMENTS, swing]).solved, []);
  });

  test("and its movement stay the same beside another body, whichever stands first", (): void => {
    const alone = play([member], [...MOMENTS, ...goals]);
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
    const { solved, movementOf } = play([member], [...MOMENTS, ...goals]);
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
    const alone = play([member], [...MOMENTS, ...goals]);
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
