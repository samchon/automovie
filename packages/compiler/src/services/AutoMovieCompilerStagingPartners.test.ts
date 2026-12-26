import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieBodySet, IAutoMovieStaging, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHandshake } from "../internal/test/trial/createHandshake";
import { createLacedHands } from "../internal/test/trial/createLacedHands";
import { createThreeOutcomes } from "../internal/test/trial/createThreeOutcomes";
import { createTrialReader } from "../internal/test/trial/createTrialReader";
import { distance } from "../internal/test/trial/distance";
import { handOf } from "../internal/test/trial/handOf";
import type { ITrialReader } from "../internal/test/trial/ITrialReader";
import { laceDigits } from "../internal/test/trial/laceDigits";
import { measureGap } from "../internal/test/trial/measureGap";
import { measureOverlap } from "../internal/test/trial/measureOverlap";
import { near } from "../internal/test/trial/near";
import { PAST_RANGE } from "../internal/test/trial/PAST_RANGE";
import { PUNCH_SECONDS } from "../internal/test/trial/PUNCH_SECONDS";
import { within } from "../internal/test/trial/within";

/*
 * Two bodies that touch: a handshake, laced hands and a punch that is blocked, lands or
 * misses.
 *
 * Every expected number is measured on the played motion and follows from the
 * declaration, from a law or from a published measurement. None is an output of the
 * engine.
 */

/** Metres and degrees that every staging of the trial allows. */
const NEAR: number = 0.005;
const TURN: number = 1;

/** Seconds by which a moment may be missed. */
const MOMENT: number = 0.001;

/** Metres by which the skin of two hands may enter each other. */
const DEPTH: number = 0.003;

/** Metres within which the wish of a digit segment to touch the other hand is met, as `closeOn` states it. */
const CLOSED: number = 0.003;

/** Seconds of one swing down and up of the shake, and how many there are. */
const PERIOD: number = 0.355;
const HALF_SWINGS: number = 7;

const EVEN: IAutoMovieStaging = createHandshake([1.75, 1.75], 0.9, true);
const SHAKES = [
  { pair: "two equal people", staging: EVEN },
  { pair: "a tall and a short person, whose digits close one after the other,", staging: createHandshake([1.75, 1.2], 0.9) },
] as const;
const FAR: IAutoMovieStaging = createHandshake([1.75, 1.75], 2.5);
const LACED: IAutoMovieStaging = createLacedHands(1.75, "a");
const OUTCOMES = (["blocked", "landed", "missed"] as const).map((outcome) => ({ outcome, staging: createThreeOutcomes(1.75, outcome) }));
const REACHED: readonly { readonly name: string; readonly staging: IAutoMovieStaging }[] = [
  ...SHAKES.map(({ pair, staging }) => ({ name: `the handshake of ${pair}`, staging })),
  { name: "the laced hands", staging: LACED },
  ...OUTCOMES.map(({ outcome, staging }) => ({ name: `the ${outcome} punch`, staging })),
];

const FIST: readonly IAutoMovieBodySet.IPart[] = [{ body: "a", part: "rightHand" }];
const GUARD: readonly IAutoMovieBodySet.IPart[] = [{ body: "b", part: "leftForearm" }, { body: "b", part: "leftHand" }];
const HEAD: readonly IAutoMovieBodySet.IPart[] = [{ body: "b", part: "head" }];

const opened: Map<IAutoMovieStaging, ITrialReader> = new Map();

/** The reader of a staging, compiled once. */
function open(staging: IAutoMovieStaging): ITrialReader {
  const reader: ITrialReader = opened.get(staging) ?? createTrialReader(staging);
  opened.set(staging, reader);
  return reader;
}

/** The deepest overlap of two hands with their digits, metres. The flat palms are left out. */
function handsOverlap(reader: ITrialReader, one: IAutoMovieBodySet, other: IAutoMovieBodySet, second: number): number {
  return measureOverlap(reader, one.only ?? [], other.only ?? [], second);
}

/** Metres by which the clasped hand of `a` lies above the middle of the two places at which a half swing begins and ends. */
function swing(reader: ITrialReader, index: number): number {
  const height = (half: number): number => reader.frame("a", "rightWeb", reader.moment("grip") + (half * PERIOD) / 2).position.y;
  return height(index + 0.5) - (height(index) + height(index + 1)) / 2;
}

describe("Two bodies that touch", (): void => {
  for (const { name, staging } of REACHED)
    test(`every contact and demand of ${name} is met, and no field stays unread`, (): void => {
      const reader = open(staging);
      assert.deepEqual(reader.findings, []);
      // What a group states that was not taken has no row.
      for (const { statement: { path }, unread, answers } of reader.compiled.report.statements) {
        const statement = reader.statements.get(path.at(-1) ?? "");
        assert.deepEqual(unread, [], path.join("/"));
        if (statement?.type !== "relation" && (statement?.type !== "goal" || statement.rank !== 100)) continue;
        assert.ok(answers.length > 0 && answers.every(({ outcome }) => outcome.type === "met"), path.join("/"));
      }
    });

  for (const { name, staging } of [...REACHED, { name: "a handshake out of reach", staging: FAR }])
    test(`no coordinate of ${name} leaves its range on the way`, (): void => {
      const reader = open(staging);
      for (const second of [0, ...within(0, reader.end, 100), reader.end])
        for (const { id, rig } of reader.compiled.motion.bodies) for (const { of, axis, least, most, unit } of rig.coordinates) {
          const value: number = reader.value(id, `${of}.${axis}`, second);
          const past: number = unit === "deg" ? PAST_RANGE.deg : PAST_RANGE.m;
          assert.ok(value >= least - past && value <= most + past, `${of}.${axis} at ${second}: ${value}`);
        }
    });
});

describe("Two people who shake hands", (): void => {
  for (const { pair, staging } of SHAKES) {
    test(`the hands of ${pair} are together from the touch to the parting, and nothing touches before`, (): void => {
      const reader = open(staging);
      const [touch, apart] = [reader.moment("touch"), reader.moment("apart")];
      for (const second of [touch, ...within(touch, apart, 60)])
        assert.ok(distance(reader.frame("a", "rightWeb", second).position, reader.frame("b", "rightWeb", second).position) <= NEAR, `webs at ${second}`);
      const [one, other] = [handOf("a", "right"), handOf("b", "right")];
      for (const second of within(0, touch, 50)) assert.ok(handsOverlap(reader, one, other, second) <= DEPTH, `hands touch at ${second}`);
      for (const second of within(touch, reader.end, 100)) assert.ok(handsOverlap(reader, one, other, second) <= DEPTH, `hands enter each other at ${second}`);
    });

    test(`each digit segment of ${pair} touches the other hand, or its miss is named as large as it is`, (): void => {
      const reader = open(staging);
      const wishes = Array.from(reader.statements.values()).filter(({ id }) => /^[ab]-closes/.test(id));
      assert.equal(wishes.length, 2 * 5 * 3);
      for (const wish of wishes) {
        assert.ok(wish.type === "goal" && wish.aim.type === "measure" && wish.aim.measure.type === "clearance", wish.id);
        const { a, b } = wish.aim.measure;
        const gap = (second: number): number => measureGap(reader, a.only ?? [], b.only ?? [], second);
        const answers = reader.compiled.report.statements.filter(({ statement }) => statement.path.at(-1) === wish.id).flatMap((row) => row.answers);
        assert.ok(answers.length > 0, `${wish.id} has an answer`);
        for (const { outcome, worst, interval: { start, end } } of answers) {
          assert.ok(worst !== null && (outcome.type === "met" || outcome.type === "nearest" || outcome.type === "impossible"), `${wish.id} is ${outcome.type}`);
          if (outcome.type === "met")
            for (const second of [start, ...within(start, end, 5), end]) assert.ok(gap(second) <= CLOSED, `${wish.id} is met and ${gap(second)} m away at ${second}`);
          // What is impossible misses at least so much, and what is nearest misses just so much.
          else {
            assert.ok(gap(worst) >= outcome.remains.value - CLOSED, `${wish.id} misses by ${gap(worst)} instead of ${outcome.remains.value} at ${worst}`);
            if (outcome.type === "nearest") near(gap(worst), outcome.remains.value, CLOSED, `${wish.id} at ${worst}`);
          }
        }
      }
    });

    test(`the hands of ${pair} swing down first, three times and a half, each time less`, (): void => {
      const reader = open(staging);
      const swings: readonly number[] = Array.from({ length: HALF_SWINGS }, (_, index) => swing(reader, index));
      swings.forEach((size, index) => assert.ok(index % 2 === 0 ? size < 0 : size > 0, `half swing ${index} is ${size}`));
      // 5.3 cm, less what the size has fallen by then: at most 0.96 over the first quarter of 3.5 swings.
      assert.ok(-swings[0]! <= 0.053 + NEAR && -swings[0]! >= 0.053 * (1 - (0.96 * 0.25) / 3.5) - 2 * NEAR, `first swing is ${swings[0]}`);
      assert.ok(Math.abs(swings[6]!) < Math.abs(swings[0]!) / 2, "the last one is small");
      // Back at the middle for the first time, a sine of 5.3 cm at 17.7 rad/s has 0.94 m/s, less the fallen size.
      const [middle, step] = [reader.moment("grip") + PERIOD / 2, 0.001];
      const speed: number = (reader.frame("a", "rightWeb", middle + step).position.y - reader.frame("a", "rightWeb", middle - step).position.y) / (2 * step);
      assert.ok(speed >= 0.94 * (1 - (0.96 * 0.5) / 3.5) - 0.05 && speed <= 0.94 + 0.05, `speed is ${speed}`);
    });
  }

  test("two equal people whose digits close at one time move alike", (): void => {
    const reader = open(EVEN);
    const middle: IAutoMovieVector3 = { x: -0.075 * 1.75, y: 0, z: 0.45 };
    for (const second of [0, ...within(0, reader.end, 60), reader.end]) {
      const [one, other] = [reader.frame("a", null, second).position, reader.frame("b", null, second).position];
      near(other.x, 2 * middle.x - one.x, NEAR, `root beside at ${second}`);
      near(other.y, one.y, NEAR, `root above at ${second}`);
      near(other.z, 2 * middle.z - one.z, NEAR, `root before at ${second}`);
      for (const { of, axis } of reader.compiled.motion.bodies.find(({ id }) => id === "a")?.rig.coordinates ?? assert.fail("a"))
        near(reader.value("b", `${of}.${axis}`, second), reader.value("a", `${of}.${axis}`, second), TURN, `${of}.${axis} at ${second}`);
    }
  });

  test("people who stand too far apart are told by how much, and neither is dragged", (): void => {
    const reader = open(FAR);
    const outcomes = reader.compiled.report.statements.filter(({ statement }) => statement.path.at(-1) === "clasp").flatMap(({ answers }) => answers.map(({ outcome }) => outcome));
    assert.ok(outcomes.length > 0);
    // Each shoulder is 0.129 of the stature beside the hips, and the web 0.354 behind it. The hips and the trunk may lean.
    for (const outcome of outcomes) {
      assert.equal(outcome.type, "impossible");
      if (outcome.type === "impossible") assert.ok(outcome.remains.unit === "m" && outcome.remains.value > 0 && outcome.remains.value < 2.5 - 2 * 0.354 * 1.75, `${outcome.remains.value} m are missing`);
    }
    assert.deepEqual(reader.spans("clasp"), []);
    for (let index = 0; index < HALF_SWINGS; ++index) assert.ok(Math.abs(swing(reader, index)) <= NEAR, `the hand of a swings at ${index}`);
    for (const second of within(0, reader.end, 60)) {
      assert.ok(handsOverlap(reader, handOf("a", "right"), handOf("b", "right"), second) < 0, `hands touch at ${second}`);
      for (const body of ["a", "b"]) for (const part of ["leftToes", "rightToes"])
        assert.ok(distance(reader.frame(body, part, second).position, reader.frame(body, part, 0).position) <= NEAR, `${part} of ${body} at ${second}`);
    }
  });
});

describe("Two people who lace their fingers", (): void => {
  test("the index of the first one lies outermost and the fingers take turns", (): void => {
    const reader = open(LACED);
    const second: number = reader.moment("touch");
    const { position, rotation } = reader.frame("a", "leftWeb", second);
    const thumbs: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
    const row = laceDigits("a").map(({ digit: { name, links: [near1, near2] } }) => {
      const [from, to] = [near1, near2].map(({ body, part }) => reader.frame(body, part, second).position) as [IAutoMovieVector3, IAutoMovieVector3];
      const along = (axis: "x" | "y" | "z"): number => ((from[axis] + to[axis]) / 2 - position[axis]) * thumbs[axis];
      return { id: `${near1.body}${name}`, place: along("x") + along("y") + along("z") };
    });
    assert.deepEqual([...row].sort((one, other) => other.place - one.place).map(({ id }) => id), row.map(({ id }) => id));
    assert.deepEqual(row.map(({ id }) => id[0]), ["a", "b", "a", "b", "a", "b", "a", "b"]);
  });

  test("the fingers go in and out without entering each other", (): void => {
    const reader = open(LACED);
    const [entered, touch, loose, apart] = ["entered", "touch", "loose", "apart"].map((id) => reader.moment(id)) as [number, number, number, number];
    for (const second of [...within(entered, touch, 100), ...within(loose, apart, 100)])
      assert.ok(handsOverlap(reader, handOf("a", "left"), handOf("b", "right"), second) <= DEPTH, `hands enter each other at ${second}`);
    const [clasp, ...others] = reader.spans("clasp");
    assert.ok(clasp !== undefined && others.length === 0);
    near(clasp.end, apart, MOMENT, "the palms part");
    for (const { digit } of laceDigits("a")) {
      const bent = (second: number): number => digit.bends.reduce((sum, { body, of, axis }) => sum + reader.value(body, `${of}.${axis}`, second), 0);
      assert.ok(bent(loose) < bent((reader.moment("grip") + loose - 0.35) / 2), `${digit.links[0].part} opens before the palms part`);
    }
  });
});

describe("A punch whose outcome follows from what it touches", (): void => {
  const [blocked, landed, missed] = OUTCOMES.map(({ staging }) => staging) as [IAutoMovieStaging, IAutoMovieStaging, IAutoMovieStaging];

  for (const { outcome, staging } of OUTCOMES)
    test(`the variation that is ${outcome} takes its own answer`, (): void => {
      const taken = open(staging).compiled.report.statements.filter(({ statement }) => statement.path[0] === "outcome" && statement.path.length > 1).map(({ statement }) => statement.path[1]);
      assert.deepEqual(Array.from(new Set(taken)), [outcome]);
    });

  test("the guard is met where it stands on the way of the fist, and the head stays untouched", (): void => {
    const [reader, free] = [open(blocked), open(landed)];
    // The fist that nothing stops, before the guard that stands higher.
    const both: ITrialReader = { ...reader, frame: (body, part, second, side) => (body === "a" ? free : reader).frame(body, part, second, side) };
    const step: number = 0.0005;
    const start: number = reader.moment("turned");
    const first: number | undefined = Array.from({ length: Math.ceil((PUNCH_SECONDS - start) / step) }, (_, index) => start + index * step)
      .find((second) => measureOverlap(both, FIST, GUARD, second) >= 0);
    assert.ok(first !== undefined, "the guard stands in the way");
    near(reader.moment("met"), first, 0.001, "met");
    for (const second of within(0, reader.end, 300)) assert.ok(measureOverlap(reader, FIST, HEAD, second) < 0, `the head is touched at ${second}`);
  });

  test("a lowered guard lets the fist through to the chin at the planned moment", (): void => {
    const reader = open(landed);
    near(reader.moment("met"), PUNCH_SECONDS, 0.005, "met");
    near(measureOverlap(reader, FIST, HEAD, reader.moment("met")), 0, NEAR, "fist on the head");
    for (const second of within(0, reader.end, 300)) assert.ok(measureOverlap(reader, FIST, GUARD, second) < 0, `the guard is touched at ${second}`);
  });

  test("a head that leans aside is missed", (): void => {
    const reader = open(missed);
    near(reader.moment("met"), PUNCH_SECONDS, MOMENT, "met");
    for (const second of within(0, reader.end, 300)) assert.ok(measureOverlap(reader, FIST, [...GUARD, ...HEAD], second) < 0, `something is touched at ${second}`);
  });

  test("the striker moves the same until the first of the three meets something", (): void => {
    const readers = [open(blocked), open(landed), open(missed)] as const;
    const until: number = Math.min(...readers.map((reader) => reader.moment("met")));
    const [first, ...others] = readers;
    for (const other of others) for (const second of [0, ...within(0, until, 60)]) {
      assert.ok(distance(other.frame("a", null, second).position, first.frame("a", null, second).position) <= NEAR, `root at ${second}`);
      for (const { of, axis } of first.compiled.motion.bodies.find(({ id }) => id === "a")?.rig.coordinates ?? assert.fail("a"))
        near(other.value("a", `${of}.${axis}`, second), first.value("a", `${of}.${axis}`, second), TURN, `${of}.${axis} at ${second}`);
    }
  });
});
