import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingManner, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { withStageCompiler } from "../../../internal/test/staging/withStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionVariation } from "../../../primitives/variation/AutoMovieMotionVariation";
import { AutoMovieMotionStriking } from "../../../templates/activity/striking/AutoMovieMotionStriking";
import { AutoMovieMotionLegs } from "../../../templates/locomotion/walking/AutoMovieMotionLegs";
import { AXES } from "./AXES";
import { variationCases } from "./variationCases";

/** What a staging may be off, metres and seconds. */
const TOLERANCE = 0.001;

const { CROWD, SKILL_LEVELS: SKILLS, STAND_SWAYS: SWAYS, PALM_SCHEDULE } = variationCases;
const { count: COUNT, first: FIRST, each: EACH } = PALM_SCHEDULE;
const REPEATS: readonly number[] = Array.from({ length: COUNT }, (_, index) => index);

/** Reachable mark for the lightweight articulated arm rig, metres. */
const MARK: IAutoMovieVector3 = { x: 0, y: 0.85, z: 0.65 };

/** Resting return point between repeated shows, metres. */
const REST: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.55 };

useStageCompiler();

describe("Levels of one act", (): void => {
  let novice: IPlayedActs;
  let practised: IPlayedActs;
  let elite: IPlayedActs;
  let steady: IPlayedActs;

  beforeAll((): void => {
    [novice, practised, elite, steady] = (["novice", "practised", "elite", "steady"] as const).map(playPalmLevel) as [IPlayedActs, IPlayedActs, IPlayedActs, IPlayedActs];
  });

  test("the same seed misses the same way at every level, by as much as its set says", (): void => {
    // Habit and chance each miss by 14, 10 and 5.6 mm.
    for (const [level, times] of [
      [novice, SKILLS.novice.place.deviation / SKILLS.elite.place.deviation],
      [practised, SKILLS.practised.place.deviation / SKILLS.elite.place.deviation],
    ] as const)
      for (const index of REPEATS) {
        const [far, near] = [missedBy(level, index), missedBy(elite, index)];
        for (const axis of ["x", "y", "z"] as const) assert.ok(Math.abs(far[axis] - times * near[axis]) < (1 + times) * TOLERANCE, `${axis} of ${index}: ${far[axis]} and ${near[axis]}`);
      }
  });

  test("the same holds for the moments", (): void => {
    // Habit and chance each miss by 35, 25 and 14 ms.
    for (const [level, times] of [
      [novice, SKILLS.novice.time.deviation / SKILLS.elite.time.deviation],
      [practised, SKILLS.practised.time.deviation / SKILLS.elite.time.deviation],
    ] as const)
      for (const index of REPEATS) assert.ok(Math.abs(lateBy(level, index) - times * lateBy(elite, index)) < (1 + times) * TOLERANCE, `${index}`);
  });

  test("no two repeats of a novice are alike, and all of a steady hand are", (): void => {
    const apart = (acts: IPlayedActs, one: number, other: number): number => {
      const [a, b] = [missedBy(acts, one), missedBy(acts, other)];
      return AutoMovieGeometryMath.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    };
    for (const index of REPEATS.slice(1)) {
      assert.ok(apart(novice, index - 1, index) > 2 * TOLERANCE, `${index}`);
      assert.ok(apart(steady, index - 1, index) < 2 * TOLERANCE, `${index}`);
      assert.ok(Math.abs(lateBy(steady, index)) < TOLERANCE);
    }
  });
});

test("nobody in a crowd raises the hand together with another one", (): void => {
  const acts: IPlayedActs = playActs({
    seconds: 2,
    bodies: CROWD.map((id, index) => placeReacher({ id, length: 0.5, at: { x: 1.4 * index, y: 0, z: 0 } })),
    statements: CROWD.flatMap((person, index): readonly IAutoMovieStagingStatement[] => {
      const moments = AutoMovieMotionVariation.offMoment({
        id: `raised ${person}`, location: here(), planned: at(STAGE_START.id, 0.9), habit: SKILLS.elite.time, chance: SKILLS.elite.time, key: "raised",
      });
      return [
        ...moments,
        AutoMovieMotionReach.through({
          id: `${person} waves`, from: STAGE_START,
          targets: [{ end: onPart(person, "tip"), target: worldAt({ x: 1.4 * index, y: 1.15, z: 0.55 }), arrives: at(`raised ${person}`), stance: UNSTATED }],
        }),
        mannerOf(person, moments.map(({ id }) => id), 3),
      ];
    }),
  });
  const seconds: readonly number[] = CROWD.map((person) => acts.second(`raised ${person}`)).sort((a, b) => a - b);
  seconds.slice(1).forEach((second, index) => assert.ok(second - seconds[index]! > TOLERANCE, `${seconds}`));
});

test("a novice sways as much more than an elite as was measured", (): void => {
  const [novice, elite] = (["novice", "elite"] as const).map(playStandLevel) as [IPlayedActs, IPlayedActs];
  const gone = (acts: IPlayedActs, second: number) => acts.frame("a", null, second).position;
  const [far, near] = [gone(novice, 0), gone(elite, 0)];
  const ratio: number = SWAYS.novice / SWAYS.elite;
  const peak: Record<"x" | "z", number> = { x: 0, z: 0 };
  for (let second: number = 1; second < 8; second += 0.5)
    for (const axis of ["x", "z"] as const) {
      const eliteShift: number = gone(elite, second)[axis] - near[axis];
      peak[axis] = Math.max(peak[axis], Math.abs(eliteShift));
      assert.ok(Math.abs(gone(novice, second)[axis] - far[axis] - ratio * eliteShift) < 2.6 * TOLERANCE, `${axis} at ${second}`);
    }
  assert.ok(peak.x > TOLERANCE && peak.z > TOLERANCE, `expected nonzero elite sway, got x=${peak.x}, z=${peak.z}`);
});

test("a combat blow varies delivery by skill table and aim by seed without changing statements outside manner.of", (): void => {
  const target: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
  const bystanderTarget: IAutoMovieVector3 = { x: 1, y: 0.95, z: 0.5 };
  const spread = { deviation: 0.015, most: 0.03 } as const;
  const playStrike = (skill: number, seed: number): IPlayedActs => playActs({
    seconds: 2,
    bodies: [
      placeReacher({ id: "arm", length: 0.5, at: ORIGIN }),
      placeReacher({ id: "other", length: 0.5, at: { x: 1, y: 0, z: 0 } }),
      placeBox({ id: "pad", half: { x: 0.03, y: 0.03, z: 0.03 }, mass: null, at: { x: 5, y: 1, z: 5 } }),
    ],
    statements: [
      AutoMovieMotionStriking.blow({
        id: "hits", from: STAGE_START, end: onPart("arm", "tip"),
        target: AutoMovieMotionVariation.offPlace({ target: worldAt(target), chance: { x: spread, y: spread }, key: "strike" }),
        speed: { along: { x: 0, y: 0, z: 1 }, value: 1, tolerance: 0.05 },
        windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
        between: { a: { bodies: ["arm"], only: [{ body: "arm", part: "far" }] }, b: { bodies: ["pad"] } },
        law: { type: "pass" },
        preparation: 0.6,
        delivery: { type: "table", by: "skill", rows: [{ at: 0, value: 0.45 }, { at: 1, value: 0.3 }] },
        finish: 0.3,
        grips: [], holds: null, goes: null, raises: [], returns: [], bearings: [], balanced: [], root: null, named: [], free: [],
      }),
      AutoMovieMotionReach.bring({
        id: "aside", from: STAGE_START, end: onPart("other", "tip"),
        target: worldAt(bystanderTarget), arrives: 0.5, stance: UNSTATED,
      }),
      AutoMovieMotionVariation.manner({
        id: "manner of arm", location: here(), body: "arm", during: during(STAGE_START, null),
        of: ["hits"], values: [{ name: "skill", value: skill }], seed,
      }),
    ],
  });

  const noviceSeed7A = playStrike(0, 7);
  const noviceSeed7B = withStageCompiler.fresh(() => playStrike(0, 7));
  const noviceSeed19 = playStrike(0, 19);
  const eliteSeed7 = playStrike(1, 7);

  // Same seed and values repeat identically.
  assert.equal(noviceSeed7A.second("hits/contact"), noviceSeed7B.second("hits/contact"));
  const pos7A = noviceSeed7A.frame("arm", "tip", noviceSeed7A.second("hits/contact")).position;
  const pos7B = noviceSeed7B.frame("arm", "tip", noviceSeed7B.second("hits/contact")).position;
  assert.deepEqual(pos7A, pos7B);

  // Distinct skill value sets change the tabled delivery duration (0.45 s vs 0.30 s after 0.6 s preparation).
  assert.ok(Math.abs(noviceSeed7A.second("hits/contact") - 1.05) <= TOLERANCE, `novice contact ${noviceSeed7A.second("hits/contact")}`);
  assert.ok(Math.abs(eliteSeed7.second("hits/contact") - 0.9) <= TOLERANCE, `elite contact ${eliteSeed7.second("hits/contact")}`);

  // Different seed produces a distinct contact aim within the declared bound while keeping delivery time.
  assert.ok(Math.abs(noviceSeed19.second("hits/contact") - 1.05) <= TOLERANCE);
  const pos19 = noviceSeed19.frame("arm", "tip", noviceSeed19.second("hits/contact")).position;
  const dx: number = pos7A.x - pos19.x;
  const dy: number = pos7A.y - pos19.y;
  assert.ok(Math.sqrt(dx * dx + dy * dy) > TOLERANCE, `two seeds must differ: ${JSON.stringify({ pos7A, pos19 })}`);
  for (const pos of [pos7A, pos19]) {
    assert.ok(Math.abs(pos.x - target.x) <= spread.most + TOLERANCE);
    assert.ok(Math.abs(pos.y - target.y) <= spread.most + TOLERANCE);
    assert.ok(Math.abs(pos.z - target.z) <= TOLERANCE);
  }

  // Statements outside manner.of do not change across seeds or skill value sets.
  const otherA = noviceSeed7A.frame("other", "tip", 0.5).position;
  assert.deepEqual(noviceSeed19.frame("other", "tip", 0.5).position, otherA);
  assert.deepEqual(eliteSeed7.frame("other", "tip", 0.5).position, otherA);
});

test("a manner says how high a blow lands and how far a gait steps", (): void => {
  const tabled = (by: string, low: number, high: number) => ({ type: "table" as const, by, rows: [{ at: 0, value: low }, { at: 1, value: high }] });
  const played = (value: number): IPlayedActs => playActs({
    bodies: [
      placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 6 }, mass: null, at: { x: 0, y: -0.5, z: 0 } }),
      placeReacher({ id: "arm", length: 0.5, at: { x: 2, y: 0, z: 0 } }),
      placeBox({ id: "pad", half: { x: 0.03, y: 0.03, z: 0.03 }, mass: null, at: { x: 3, y: 1, z: 5 } }),
      placeWalker({ id: "walker", legs: 6, height: 0.52, speed: 0.08 }),
    ],
    statements: [
      AutoMovieMotionStriking.blow({
        id: "hits", from: STAGE_START, end: onPart("arm", "tip"),
        target: shifted(worldAt({ x: 2, y: 0.7, z: 0.7 }), { y: tabled("height", -0.05, 0.1) }),
        speed: { along: { x: 0, y: 0, z: 1 }, value: 1, tolerance: 0.05 },
        windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
        between: { a: { bodies: ["arm"], only: [{ body: "arm", part: "far" }] }, b: { bodies: ["pad"] } },
        law: { type: "pass" }, preparation: 0.6, delivery: 0.4, finish: 0.3,
        grips: [], holds: null, goes: null, raises: [], returns: [], bearings: [], balanced: [], root: null, named: [], free: [],
      }),
      AutoMovieMotionLegs.go({
        id: "walks", from: STAGE_START, body: "walker", trunk: onPart("walker"),
        feet: { foot0: 0, foot1: 0.5, foot2: 0.5, foot3: 0, foot4: 0, foot5: 0.5 }, passes: 1,
        stride: { z: tabled("stride", 0.12, 0.16) }, period: 2, duty: 0.75, lift: 0.02, sinks: 0.03, near: 0.015,
      }),
      AutoMovieMotionVariation.manner({ id: "arm way", location: here(), body: "arm", during: during(STAGE_START, null), values: [{ name: "height", value }] }),
      AutoMovieMotionVariation.manner({ id: "leg way", location: here(), body: "walker", during: during(STAGE_START, null), values: [{ name: "stride", value }] }),
    ],
  });
  // Between two rows a table goes straight. The trunk is over a foot half way through its stand of
  // 0.75 passes, so in one pass a foot that leaves at the begin comes 1 - 0.375 strides on.
  for (const [value, height, stride] of [[0, 0.65, 0.12], [0.5, 0.725, 0.14], [1, 0.8, 0.16]] as const) {
    const one = played(value);
    const landed: number = one.frame("arm", "tip", one.second("hits/contact")).position.y;
    assert.ok(Math.abs(landed - height) <= TOLERANCE, `the blow of ${value} lands at ${landed} m`);
    const [start, end] = [0, one.second("walks/end")].map((second) => one.frame("walker", "foot0", second).position.z) as [number, number];
    assert.ok(Math.abs(end - start - 0.625 * stride) <= TOLERANCE, `the first foot of ${value} steps ${end - start} m`);
  }
});

test("a locomotion gait varies pass period by skill table without changing statements outside manner.of", (): void => {
  const ground = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 6 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
  const tripods = { foot0: 0, foot1: 0.5, foot2: 0.5, foot3: 0, foot4: 0, foot5: 0.5 } as const;
  const bystanderTarget: IAutoMovieVector3 = { x: 2, y: 0.9, z: 0.5 };

  const playBySkill = (skill: number): IPlayedActs => playActs({
    bodies: [
      ground,
      placeWalker({ id: "walker", legs: 6, height: 0.52, speed: 0.08 }),
      placeReacher({ id: "other", length: 0.5, at: { x: 2, y: 0, z: 0 } }),
    ],
    statements: [
      AutoMovieMotionLegs.go({
        id: "walks", from: STAGE_START, body: "walker", trunk: onPart("walker"),
        feet: tripods, passes: 1, stride: { z: 0.16 },
        period: { type: "table", by: "skill", rows: [{ at: 0, value: 2.2 }, { at: 1, value: 1.8 }] },
        duty: 0.75, lift: 0.02, sinks: 0.03, near: 0.015,
      }),
      AutoMovieMotionReach.bring({
        id: "aside", from: STAGE_START, end: onPart("other", "tip"),
        target: worldAt(bystanderTarget), arrives: 0.5, stance: UNSTATED,
      }),
      AutoMovieMotionVariation.manner({
        id: "pace", location: here(), body: "walker", during: during(STAGE_START, null),
        of: ["walks"], values: [{ name: "skill", value: skill }],
      }),
    ],
  });

  const slow = playBySkill(0);
  const fast = playBySkill(1);
  // 1 pass + 0.5 last-foot phase = 1.5 passes (3.3 s vs 2.7 s); both advance 1.5 * 0.16 = 0.24 m.
  assert.ok(Math.abs(slow.second("walks/end") - 3.3) <= TOLERANCE, `slow end ${slow.second("walks/end")}`);
  assert.ok(Math.abs(fast.second("walks/end") - 2.7) <= TOLERANCE, `fast end ${fast.second("walks/end")}`);
  assert.ok(Math.abs(slow.frame("walker", null, slow.second("walks/end")).position.z - 0.24) <= 0.02);
  assert.ok(Math.abs(fast.frame("walker", null, fast.second("walks/end")).position.z - 0.24) <= 0.02);
  assert.deepEqual(fast.frame("other", "tip", 0.5).position, slow.frame("other", "tip", 0.5).position);
});

test.each(["occurrence", "body"] as const)("a locomotion gait varies pass period by seed per %s without changing statements outside manner.of", (per): void => {
  const ground = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 6 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
  const tripods = { foot0: 0, foot1: 0.5, foot2: 0.5, foot3: 0, foot4: 0, foot5: 0.5 } as const;
  const bystanderTarget: IAutoMovieVector3 = { x: 2, y: 0.9, z: 0.5 };
  const playBySeed = (seed: number): IPlayedActs => playActs({
    bodies: [
      ground,
      placeWalker({ id: "walker", legs: 6, height: 0.52, speed: 0.08 }),
      placeReacher({ id: "other", length: 0.5, at: { x: 2, y: 0, z: 0 } }),
    ],
    statements: [
      AutoMovieMotionLegs.go({
        id: "walks", from: STAGE_START, body: "walker", trunk: onPart("walker"),
        feet: tripods, passes: 1, stride: { z: 0.16 },
        period: { type: "drawn", law: "normal", mean: 2, deviation: 0.12, most: 0.2, per, key: "cadence" },
        duty: 0.75, lift: 0.02, sinks: 0.03, near: 0.015,
      }),
      AutoMovieMotionReach.bring({
        id: "aside", from: STAGE_START, end: onPart("other", "tip"),
        target: worldAt(bystanderTarget), arrives: 0.5, stance: UNSTATED,
      }),
      AutoMovieMotionVariation.manner({
        id: "pace", location: here(), body: "walker", during: during(STAGE_START, null),
        of: ["walks"], seed,
      }),
    ],
  });

  const seed7A = playBySeed(7);
  const seed7B = withStageCompiler.fresh(() => playBySeed(7));
  const seed19 = playBySeed(19);
  assert.equal(seed7A.second("walks/end"), seed7B.second("walks/end"));
  assert.ok(Math.abs(seed7A.second("walks/end") - seed19.second("walks/end")) > TOLERANCE, `two seeds must differ: ${seed7A.second("walks/end")} vs ${seed19.second("walks/end")}`);
  for (const run of [seed7A, seed19]) {
    const end = run.second("walks/end");
    assert.ok(end >= 1.5 * 1.8 - TOLERANCE && end <= 1.5 * 2.2 + TOLERANCE, `drawn end within bound: ${end}`);
    assert.ok(Math.abs(run.frame("walker", null, end).position.z - 0.24) <= 0.02);
  }
  assert.deepEqual(seed19.frame("other", "tip", 0.5).position, seed7A.frame("other", "tip", 0.5).position);
});

test("five variation plays reuse one drawn and one table act per body and replay the first seed in a fresh session", (): void => {
  const built = { named: [] as string[], beside: [] as string[] };
  const bodies = { named: 0, beside: 0 };
  const waits = { named: [] as number[], beside: [] as number[] };
  const sessions: ReturnType<typeof withStageCompiler.current>[] = [];
  const { actOf, span } = checkVaried;
  checkVaried({
    seconds: 2, gravity: 0,
    numbers: { wait: span(1, "begin", "end") },
    body: (who) => {
      ++bodies[who];
      return placeBox({
        id: who, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1,
        at: { x: who === "named" ? 0 : 2, y: 0, z: 0 },
      });
    },
    act: (who, { wait }) => {
      assert.ok(typeof wait === "object");
      built[who].push(wait.type);
      return [{
        type: "group", id: actOf(who), location: here(),
        statements: [
          { ...after("begin", STAGE_START, 0), location: here() },
          { ...after("end", STAGE_START, wait), location: here() },
        ],
      }];
    },
    holds: (played, who) => {
      if (who === "named") sessions.push(withStageCompiler.current());
      waits[who].push(played.second(actOf(who) + "/end"));
      assert.equal(played.frame(who, null, 1).position.x, who === "named" ? 0 : 2);
    },
  });
  assert.deepEqual(bodies, { named: 1, beside: 1 });
  assert.deepEqual(built, { named: ["drawn", "table"], beside: ["drawn", "table"] });
  assert.deepEqual(waits.beside, [1, 1, 1, 1, 1]);
  assert.equal(waits.named.length, 5);
  assert.equal(waits.named[1], waits.named[0]);
  assert.notEqual(waits.named[2], waits.named[0]);
  assert.deepEqual(waits.named.slice(3), [0.875, 1.125]);
  assert.equal(sessions.length, 5);
  assert.ok(sessions[0] && sessions[1] && sessions[0] !== sessions[1]);
  for (const session of sessions.slice(2)) assert.equal(session, sessions[0]);
});

test("two statements on one body share a body draw and draw separately per occurrence", (): void => {
  const clocks = (per: "body" | "occurrence") => {
    const period = { type: "drawn", law: "even", key: "cadence", mean: 2, deviation: 0.2, per } as const;
    const of = ["first", "second"];
    const played = playActs({
      gravity: 0,
      bodies: [placeBox({ id: "walker", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: ORIGIN })],
      statements: [
        ...of.map((id) => ({ ...after(id, STAGE_START, period), location: here() })),
        mannerOf("walker", of, 7),
      ],
    });
    return of.map((id) => played.second(id));
  };
  const shared = clocks("body");
  const separate = clocks("occurrence");
  for (const value of [...shared, ...separate])
    assert.ok(value >= 1.8 && value <= 2.2 && value !== 2, String(value));
  assert.equal(shared[0], shared[1]);
  assert.notEqual(separate[0], separate[1]);
});

function playPalmLevel(level: keyof typeof SKILLS): IPlayedActs {
  const { place, time } = SKILLS[level];
  const each = { x: place, y: place, z: place };
  const tip = onPart("a", "tip");
  const mark = worldAt(MARK);
  const rest = worldAt(REST);
  const moments = REPEATS.map((index) => {
    const plan = { ...after(`shown plan${index}`, STAGE_START, FIRST + index * EACH), location: here() };
    return [plan, ...AutoMovieMotionVariation.offMoment({ id: `shown${index}`, location: here(), planned: at(plan.id), habit: time, chance: time, key: "shown" })];
  });
  const [first, ...others] = REPEATS.flatMap((index) => [
    { end: tip, target: AutoMovieMotionVariation.offPlace({ target: mark, habit: each, chance: each, key: "mark" }), arrives: at(`shown${index}`), stance: UNSTATED },
    { end: tip, target: rest, arrives: 0.35, stance: UNSTATED },
  ]);
  return playActs({
    seconds: FIRST + REPEATS.length * EACH + 0.4,
    bodies: [placeReacher({ id: "a", length: 0.5, at: ORIGIN })],
    statements: [
      ...moments.flat(),
      AutoMovieMotionReach.through({ id: "shows", from: STAGE_START, targets: [first!, ...others] }),
      mannerOf("a", ["shows", ...moments.flat().map(({ id }) => id)], 7),
    ],
  });
}

function playStandLevel(level: keyof typeof SWAYS): IPlayedActs {
  return playActs({
    seconds: 8,
    gravity: 0,
    bodies: [placeBox({ id: "a", half: { x: 0.15, y: 0.15, z: 0.15 }, mass: 1, at: { x: 0, y: 0.5, z: 0 } })],
    statements: ([["aside", AXES.left, 5], ["ahead", AXES.ahead, 6]] as const).map(([id, move, seed]) =>
      AutoMovieMotionPosture.layOver({
        id: `sways ${id}`, location: here(), from: STAGE_START, lasts: null, ramp: 0.5, size: SWAYS[level],
        law: { type: "noise", seed, frequency: 0.4, parts: 2 },
        on: [{ type: "frame", frame: onPart("a"), in: { type: "world" }, move }],
      }),
    ),
  });
}

function mannerOf(body: string, of: readonly string[], seed: number): IAutoMovieStagingManner {
  return AutoMovieMotionVariation.manner({ id: `manner of ${body}`, location: here(), body, during: during(STAGE_START, null), of, seed });
}

function missedBy(acts: IPlayedActs, index: number): { readonly x: number; readonly y: number; readonly z: number } {
  const { x, y, z } = acts.frame("a", "tip", acts.second(`shown${index}`)).position;
  return { x: x - MARK.x, y: y - MARK.y, z: z - MARK.z };
}

function lateBy(acts: IPlayedActs, index: number): number {
  return acts.second(`shown${index}`) - acts.second(`shown plan${index}`);
}
