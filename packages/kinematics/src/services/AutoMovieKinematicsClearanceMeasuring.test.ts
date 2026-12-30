import { readEveryOrder } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieResolvedRig, IAutoMovieRig, IAutoMovieStagingMeeting, IAutoMovieStagingMeetingLaw } from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import { viewPieces } from "../internal/motion-measuring/viewPieces";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { countTravels } from "../internal/test/countTravels";
import { playStated } from "../internal/test/playStated";
import { AutoMovieKinematicsClearanceMeasuring } from "./AutoMovieKinematicsClearanceMeasuring";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";

/** A loose ball with a radius of 0.1 m. */
const BALL: IAutoMovieRig = {
  type: "rig", id: "ball", materials: [{ id: "steel", friction: 0.4 }], sites: [],
  links: [{
    id: "ball", mass: null,
    solids: [{ kind: "sphere", id: "round", material: "steel", radius: 0.1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }],
  }],
};

/** A cart that slides past a post of its own rail. Both links share a joint, so only the relation asks for them. */
const RAIL: IAutoMovieRig = {
  ...BALL, id: "rail",
  links: [BALL.links[0]!, { ...BALL.links[0]!, id: "cart", solids: BALL.links[0]!.solids.map((solid) => ({ ...solid, id: "load" })) }],
  joints: [{
    id: "slide", parent: "ball", child: "cart", frame: { position: { x: 0, y: 0, z: 0.25 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    motion: { type: "axes", axes: [{ id: "only", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -1, most: 1 }, rest: -1 }] },
  }],
  relations: [{ type: "apart", id: "free", a: ["ball"], b: ["cart"], gap: 0.1, tolerance: 0.001 }],
};

const meets = (law: IAutoMovieStagingMeetingLaw, id: string = "law", during: IAutoMovieStagingMeeting["during"] = { type: "interval", from: { type: "instant", id: "start" }, to: null }): IAutoMovieStagingMeeting =>
  ({ type: "meeting", id, during, a: { bodies: ["post"] }, b: { bodies: ["runner"] }, law });

/** A runner passes a post at `aside` metres from centre to centre, half a second after the begin. */
function run(aside: number, stated: Partial<playStated.IProps> = {}) {
  const played: playStated.IPlayed = playStated({
    end: 1, clearance: { margin: 0.1 }, statements: [],
    bodies: [{ id: "post", rig: BALL, fixed: true }, { id: "runner", rig: BALL, place: [[-1, 2], 0, aside] }],
    ...stated,
  });
  const { motion, schedule, staging } = played;
  return {
    ...played,
    movement: { staging, schedule, pieces: viewPieces(staging, motion), prepared: acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) })) },
  };
}

const whole = { start: 0, end: 1 };
const RUNS: readonly AutoMovieKinematicsClearanceMeasuring.ISpan[] = [{ body: 1, interval: whole }];
const measure = (
  movement: AutoMovieKinematicsClearanceMeasuring.IMovement,
  more: Partial<AutoMovieKinematicsClearanceMeasuring.IProps> = {},
): AutoMovieKinematicsClearanceMeasuring.IMeasurements =>
  acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...movement, moving: RUNS, later: [], last: null, ...more }));
const near = (actual: number | null, expected: number, error: number): void =>
  assert.ok(actual !== null && Math.abs(actual - expected) <= error, `${actual} is not ${expected}`);

describe("AutoMovieKinematicsClearanceMeasuring", (): void => {
  test("a stage schedule needs no link travel and unchanged pieces share one placement", (): void => {
    const { movement: uncut } = run(0.25);
    const reference = AutoMovieKinematicsClearanceMeasuring.read(uncut);
    reference.at({ second: 0.5, side: "right", named: [] });
    const { movement, travels } = countTravels({
      ...uncut,
      pieces: Array.from({ length: 32 }, (_, i) => uncut.pieces.map((one) => ({
        ...one, interval: { start: i / 32, end: (i + 1) / 32 },
      }))).flat(),
    }, 1);
    const stages = AutoMovieKinematicsClearanceMeasuring.read(movement, "stages");
    const schedule = stages.seconds(whole);
    for (let i: number = 1; i < 32; ++i) assert.ok(schedule.includes(i / 32));
    assert.deepEqual(stages.during(whole), reference.during(whole));
    assert.equal(travels(), 0);
    const reader = AutoMovieKinematicsClearanceMeasuring.read(movement);
    assert.deepEqual(reader.seconds(whole), schedule);
    // The first pose that is asked places the links, and all later ones share that.
    assert.equal(travels(), 0);
    reader.at({ second: 0.5, side: "left", named: [] });
    assert.equal(travels(), 1);
    for (const second of [0.5, ...schedule, 0.5])
      for (const side of ["left", "right"] as const) {
        const at = { second, side, named: [] };
        assert.deepEqual(reader.at(at), reference.at(at));
      }
    assert.equal(travels(), 1);
  });

  test.each([16, 32])("the clearance reader visits %i piece windows without rescanning the movement", (count) => {
    const { movement: original } = run(0.25);
    const expected = AutoMovieKinematicsClearanceMeasuring.read(original);
    const cuts = Array.from({ length: count }, (_, i) => ({ start: i / count, end: (i + 1) / count }));
    let reads = 0;
    const pieces = cuts.flatMap((interval) => original.pieces.map((one) => ({
      ...one, get interval() { ++reads; return interval; },
    })));
    const { movement, travels } = countTravels({ ...original, pieces }, 1);
    const reader = AutoMovieKinematicsClearanceMeasuring.read(movement);
    const stages = reader.during(whole);
    assert.deepEqual(stages, expected.during(whole));
    assert.deepEqual(reader.during(whole), stages);
    const initial = reader.seconds(whole);
    reads = 0;
    const repeat = reader.seconds({ ...whole });
    assert.deepEqual(repeat, initial);
    assert.notEqual(repeat, initial);
    const repeated = reads;
    assert.equal(travels(), 0);
    reads = 0;
    for (const { start, end } of [...cuts].reverse()) {
      const query = { second: (start + end) / 2, side: "right" as const, named: [] };
      assert.deepEqual(reader.at(query), expected.at(query));
    }
    const sampled = reads;
    assert.equal(travels(), 1);
    const middle = { start: 0.25, end: 0.75 };
    const fresh = AutoMovieKinematicsClearanceMeasuring.read(movement, "stages");
    assert.deepEqual(reader.seconds(middle), fresh.seconds(middle));
    assert.deepEqual(reader.seconds(whole), initial);
    assert.deepEqual(reader.during(middle), fresh.during(middle));
    assert.equal(travels(), 1);
    assert.ok(repeated === 0 && sampled <= 4 * pieces.length, JSON.stringify({ repeated, sampled, pieces: pieces.length }));
  });

  test("empty pair selections keep travel findings without placing a single link", (): void => {
    for (const law of ["pass", "solid"] as const) {
      const { movement }: ReturnType<typeof run> = run(0.25, {
        clearance: null, statements: [meets({ type: law })],
      });
      const { prepared }: typeof movement = movement;
      for (const missing of [false, true]) {
        let balls: number = 0;
        const reader: AutoMovieKinematicsClearanceMeasuring.IReader = AutoMovieKinematicsClearanceMeasuring.read({
          ...movement,
          pieces: missing ? movement.pieces.slice(0, 1) : movement.pieces,
          prepared: {
            ...prepared,
            bodies: {
              ...prepared.bodies,
              get balls(): Float64Array {
                ++balls;
                return prepared.bodies.balls;
              },
            },
          },
        });
        const asked: boolean = law === "solid" && !missing;
        for (const side of ["left", "right"] as const) {
          const reading: AutoMovieKinematicsClearanceMeasuring.IReading = reader.at({
            second: 0.5, side,
            named: [{ a: { body: 0, link: 0 }, b: { body: 1, link: 0 }, gap: 0.5 }],
          });
          assert.deepEqual([...reading.first], asked ? [0, 1] : [-1, -1]);
          assert.equal(reading.pairs.length, Number(asked));
          if (asked) assert.equal(reading.pairs[0]!.pair.gap, 0.5);
          assert.equal(reading.slack, movement.staging.staging.tolerance.distance / 2);
          assert.equal(reading.findings.length, Number(missing));
          if (missing) assert.equal(reading.findings[0]!.kind, "missing");
        }
        assert.equal(balls > 0, law === "solid");
      }
    }
  });

  test("a changed path at a piece cut keeps the two one-sided pair sets", (): void => {
    const { movement } = run(0.25);
    const far = run(2).movement.pieces;
    const pieces = [
      ...movement.pieces.map((one) => ({ ...one, interval: { start: 0, end: 0.5 } })),
      ...far.map((one) => ({ ...one, interval: { start: 0.5, end: 1 } })),
    ];
    const reader = AutoMovieKinematicsClearanceMeasuring.read({ ...movement, pieces });
    for (const side of ["left", "right", "left"] as const) {
      const reading = reader.at({ second: 0.5, side, named: [] });
      assert.deepEqual(reading.findings, []);
      assert.equal(reading.pairs.length, side === "left" ? 1 : 0);
    }
  });

  test("the order of the seconds changes no reading, within pieces that go on and where the path changes", (): void => {
    const { movement } = run(0.25);
    const { pieces: far } = run(2).movement;
    const pieces = [movement.pieces, movement.pieces, far, far].flatMap((list, at) =>
      list.map((one) => ({ ...one, interval: { start: at / 4, end: (at + 1) / 4 } })));
    const { kept, fresh } = readEveryOrder(
      () => AutoMovieKinematicsClearanceMeasuring.read({ ...movement, pieces }).at,
      [0, 0.25, 0.375, 0.5, 0.75, 1].flatMap((second) => (["left", "right"] as const).flatMap((side) =>
        [[], [{ a: { body: 0, link: 0 }, b: { body: 1, link: 0 }, gap: 0.5 }]].map((named) => ({ second, side, named })))),
    );
    assert.deepEqual(kept, fresh);
  });

  test("the side of a cubic jump is independent of a piece boundary at the same second", (): void => {
    const { movement } = run(0.25);
    const coefficients = Float64Array.of(
      0, 0, 0, 0, 0, 0, 0, 0, 0.25, 0, 0, 0,
      2, 0, 0, 0, 0, 0, 0, 0, 0.25, 0, 0, 0,
    );
    const pieces = movement.pieces.map((one) => one.body !== 1 ? one : {
      ...one, place: { ...one.place!, times: Float64Array.of(0, 0.5, 1), coefficients },
    });
    const split = [0, 0.5].flatMap((start) =>
      pieces.map((one) => ({ ...one, interval: { start, end: start + 0.5 } })),
    );
    for (const input of [pieces, split]) {
      const reader = AutoMovieKinematicsClearanceMeasuring.read({ ...movement, pieces: input });
      for (const side of ["left", "right", "left"] as const)
        for (const second of [0, 0.5, 1]) {
          const result = reader.at({ second, side, named: [] });
          assert.deepEqual(result.findings, []);
          assert.equal(result.pairs.length, second === 0 || (second === 0.5 && side === "left") ? 1 : 0);
        }
    }
  });

  test("reports missing travel with the surviving pairs on slices and at an isolated instant", (): void => {
    const { movement } = run(0, {
      bodies: [
        { id: "post", rig: BALL, fixed: true },
        { id: "runner", rig: BALL, place: [[-1, 2], 0, 0.25] },
        { id: "other", rig: BALL },
      ],
    });
    const pieces = movement.pieces.filter(({ body }) => body !== 2);
    const instant = { ...pieces[0]!, interval: { start: 0.5, end: 0.5 } };
    for (const input of [pieces, [...pieces, instant]]) {
      const reader = AutoMovieKinematicsClearanceMeasuring.read({ ...movement, pieces: input });
      for (const second of [0.5, 0.45, 0.5]) {
        const result = reader.at({ second, side: "right", named: [] });
        assert.deepEqual(result.pairs.map(({ pair }) => [pair.a, pair.b]), [[0, 1]]);
        assert.deepEqual(result.findings.map(({ producer, kind, segments }) => [producer, kind, segments]), [
          ["AutoMovieKinematicsLinkTravel.prepare", "missing", ["movement", "pieces"]],
        ]);
        assert.match(result.findings[0]!.reason, /other/);
      }
    }
  });

  test("samples a reversal and both sides of a law change between drawn frames", (): void => {
    const { movement } = run(0, {
      bodies: [
        { id: "post", rig: BALL, fixed: true },
        { id: "runner", rig: BALL, place: [[0.4, -1, 100], 0, 0] },
      ],
      instants: { switch: 0.013 },
      statements: [meets({ type: "clear", margin: 0.2 }, "wide", { type: "interval", from: { type: "instant", id: "switch" }, to: null })],
    });
    const reader = AutoMovieKinematicsClearanceMeasuring.read(movement);
    const seconds = reader.seconds({ start: 0, end: 0.02 });
    assert.ok(seconds.some((time) => Math.abs(time - 0.005) < 1e-12));
    assert.ok(seconds.includes(0.013));
    assert.ok(seconds.every((time, i) => i === 0 || time > seconds[i - 1]!));
  });

  test("two balls that pass too near are found with the second and the distance of the nearest point", (): void => {
    const [found, ...others] = measure(run(0.25).movement);
    assert.equal(others.length, 0);
    assert.ok(found!.away && found!.yields === null);
    const { a, answer, b, gap, interval, least, statement, worst } = found!.clearance;
    assert.deepEqual([a, b, gap, statement, answer], [{ body: 0, link: 0 }, { body: 1, link: 0 }, 0.1, -1, "below"]);
    // The centres are sqrt(x^2 + 0.25^2) apart, so 0.3 m at x = sqrt(0.0275).
    near(worst, 0.5, 0.02);
    near(least, 0.05, 0.001);
    const half: number = Math.sqrt(0.0275) / 2;
    assert.ok(interval.start >= 0.5 - half - 0.01 && interval.end <= 0.5 + half + 0.01 && interval.start <= 0.5 && interval.end >= 0.5);
  });

  test("two balls that keep their gap have one entry for the whole time", (): void => {
    const [found, ...others] = measure(run(0.5).movement);
    assert.equal(others.length, 0);
    assert.equal(found!.clearance.answer, "clear");
    assert.deepEqual(found!.clearance.interval, whole);
    assert.ok(found!.clearance.least! <= 0.3 + 1e-9);
  });

  test("a stated law decides the gap, who yields and whether another way is looked for", (): void => {
    const of = (law: IAutoMovieStagingMeetingLaw) => measure(run(0.25, { statements: [meets(law)] }).movement);
    const [clear] = of({ type: "clear", margin: 0.2, yields: "b" });
    assert.deepEqual([clear!.clearance.gap, clear!.clearance.answer, clear!.away, clear!.yields], [0.2, "below", true, "b"]);
    const [solid] = of({ type: "solid" });
    assert.deepEqual([solid!.clearance.answer, solid!.away], ["clear", false]);
    assert.deepEqual(of({ type: "pass" }), []);
  });

  test("a side keeps its name where the pair stands the other way round", (): void => {
    const turned: IAutoMovieStagingMeeting = { ...meets({ type: "clear", yields: "a" }), a: { bodies: ["runner"] }, b: { bodies: ["post"] } };
    const [found] = measure(run(0.25, { statements: [turned] }).movement);
    assert.deepEqual([found!.clearance.a.body, found!.clearance.b.body, found!.yields], [0, 1, "b"]);
  });

  test("what a rig states of its own links is measured in the movement that is played", (): void => {
    const of = (rig: IAutoMovieRig, way: readonly number[]) =>
      measure(run(0, { bodies: [{ id: "machine", rig, values: { slide: way } }] }).movement, { moving: [{ body: 0, interval: whole }] });
    const [passes] = of(RAIL, [-1, 2]);
    assert.equal(passes!.clearance.answer, "below");
    near(passes!.clearance.worst, 0.5, 0.01);
    near(passes!.clearance.least, 0.05, 0.001);
    // The same rig in a movement that stays away from the post.
    assert.equal(of(RAIL, [-1, 0.5])[0]!.clearance.answer, "clear");
    const { relations: _, ...bare } = RAIL;
    assert.deepEqual(of(bare, [-1, 2]), []);
  });

  test("what a staging states of two parts of one body outranks the relation of its rig", (): void => {
    const played = (statements: readonly IAutoMovieStagingMeeting[]) =>
      run(0, { bodies: [{ id: "machine", rig: RAIL, values: { slide: [-1, 2] } }], statements }).movement;
    const own = (law: IAutoMovieStagingMeetingLaw): IAutoMovieStagingMeeting => ({
      ...meets(law),
      a: { bodies: ["machine"], only: [{ body: "machine", part: "ball" }] },
      b: { bodies: ["machine"], only: [{ body: "machine", part: "cart" }] },
    });
    const of = (law: IAutoMovieStagingMeetingLaw) =>
      measure(played([own(law)]), { moving: [{ body: 0, interval: whole }] });
    const [solid] = of({ type: "solid" });
    assert.deepEqual([solid!.clearance.answer, solid!.away], ["clear", false]);
    assert.deepEqual(of({ type: "pass" }), []);
    assert.equal(of({ type: "clear", margin: 0.04 })[0]!.clearance.answer, "clear");
    // A pose that is solved hears of the pair, though no statement names it.
    const { pairs } = AutoMovieKinematicsClearanceMeasuring.read(played([])).at({ second: 0.5, side: "right", named: [] });
    assert.deepEqual(pairs.map(({ pair, statement }) => [pair, statement]), [[{ type: "apart", a: 0, b: 1, gap: 0.1 }, null]]);
  });

  test("a pair for which nobody states a distance has no entry", (): void => {
    assert.deepEqual(measure(run(0.25, { clearance: null }).movement), []);
  });

  test("bodies that are not looked at, or whose movement comes later, are left out", (): void => {
    const { movement } = run(0.25);
    assert.deepEqual(measure(movement, { moving: [] }), []);
    assert.deepEqual(measure(movement, { later: [{ body: 0, interval: whole }] }), []);
    // Only the second half is asked, and the way before it stays unread.
    const [found] = measure(movement, { moving: [{ body: 1, interval: { start: 0.55, end: 1 } }] });
    assert.ok(found!.clearance.interval.start >= 0.55);
  });

  test("a pair of which neither link has moved keeps its answer, and another one is measured again", (): void => {
    const first = run(0.25);
    const before = measure(first.movement);
    // An answer that no measuring gives shows where it was taken from.
    const detached = before.map((one) => ({ ...one, clearance: { ...one.clearance, least: 0.0123 } }));
    const marked: AutoMovieKinematicsClearanceMeasuring.IMeasurements = Object.assign(
      [...detached],
      { searches: before.searches },
    );
    const last = { schedule: first.movement.schedule, pieces: first.movement.pieces, moving: RUNS, later: [], measured: marked };
    // The same numbers in other arrays are the same movement, while a copy without its search map is measured again.
    assert.equal(measure(run(0.25).movement, { last })[0]!.clearance.least, 0.0123);
    near(measure(run(0.25).movement, { last: { ...last, measured: detached } })[0]!.clearance.least, 0.05, 0.001);
    near(measure({ ...first.movement, pieces: run(0.26).movement.pieces }, { last })[0]!.clearance.least, 0.06, 0.001);
    // What that look had left out is no answer now.
    near(measure(first.movement, { last: { ...last, later: [{ body: 0, interval: whole }] } })[0]!.clearance.least, 0.05, 0.001);
  });

  test("a second hears the pairs that are near and those that are named, with the larger gap", (): void => {
    const { movement } = run(0.25);
    const at = (second: number, named: readonly AutoMovieKinematicsClearanceMeasuring.INamed[] = []) =>
      AutoMovieKinematicsClearanceMeasuring.read(movement).at({ second, side: "right", named });
    const { first, pairs } = at(0.5);
    assert.deepEqual(pairs, [{ pair: { type: "apart", a: 0, b: 1, gap: 0.1 }, statement: null, rank: 200 }]);
    assert.deepEqual([...first], [0, 1]);
    // At the begin the centres are about a metre apart, and both balls with the gap reach 0.5 m.
    assert.deepEqual(at(0).pairs, []);
    assert.deepEqual([...at(0).first], [-1, -1]);
    const pair = { a: { body: 1, link: 0 }, b: { body: 0, link: 0 } };
    assert.equal(at(0, [{ ...pair, gap: 0.15 }]).pairs[0]!.pair.gap, 0.15);
    assert.equal(at(0, [{ ...pair, gap: 0.05 }]).pairs[0]!.pair.gap, 0.1);
    // Two wishes that name it from its two sides bind it once.
    const turned = { a: pair.b, b: pair.a };
    assert.deepEqual(at(0, [{ ...pair, gap: 0.12 }, { ...turned, gap: 0.15 }]).pairs, at(0, [{ ...pair, gap: 0.15 }]).pairs);
  });

  test("the gaps over a time are cut where a statement changes them", (): void => {
    const { movement, numberOf } = run(0.25, {
      instants: { half: 0.5 },
      statements: [meets({ type: "clear", margin: 0.2 }, "wide", { type: "interval", from: { type: "instant", id: "half" }, to: null })],
    });
    const reader = AutoMovieKinematicsClearanceMeasuring.read(movement);
    assert.deepEqual(reader.seconds({ start: 0.25, end: 0.27 }), [0.25, 0.26, 8 / 30, 0.27]);
    const stages = reader.during({ start: 0.25, end: 1 });
    assert.deepEqual(stages.map(({ pairs, until }) => [until, pairs[0]!.pair.gap, pairs[0]!.statement]), [[0.5, 0.1, -1], [1, 0.2, numberOf("wide")]]);
  });

  test("re-measures instead of clamping worst when a cached breach subinterval excludes the old minimum", (): void => {
    // Runner passes post at t = 0.5 with gap 0.05 (< 0.1); on [0.8, 1] the two balls are well past each other (clear).
    const first = run(0.25);
    const full = measure(first.movement);
    assert.equal(full[0]!.clearance.answer, "below");
    near(full[0]!.clearance.worst, 0.5, 0.02);

    const last = { schedule: first.movement.schedule, pieces: first.movement.pieces, moving: RUNS, later: [], measured: full };
    const tailWindow = { start: 0.8, end: 1 };
    const tailMoving: readonly AutoMovieKinematicsClearanceMeasuring.ISpan[] = [{ body: 1, interval: tailWindow }];
    const clippedCached = measure(first.movement, { moving: tailMoving, last });
    const clippedFresh = measure(first.movement, { moving: tailMoving, last: null });
    assert.equal(clippedCached.length, clippedFresh.length);
    assert.equal(clippedCached[0]!.clearance.answer, "clear");
    assert.equal(clippedFresh[0]!.clearance.answer, "clear");
  });

  test("rigs that were prepared one by one are joined to the bit as if all their links had been one list", (): void => {
    const [person, horse, machine, rail] = [TWO_LEGGED_RIG, FOUR_LEGGED_RIG, EXCAVATOR_RIG, RAIL].map((rig) =>
      acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig })));
    // One triangle of a plate on the horse's loin names a corner that is not there.
    const animal: IAutoMovieResolvedRig = { ...horse!, rig: { ...horse!.rig, links: horse!.rig.links.map((link) =>
      link.id !== "loin" ? link : { ...link, solids: [...link.solids, {
        kind: "mesh", id: "plate", material: "horn", closed: false,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        positions: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0), indices: Uint32Array.of(0, 1, 7),
      }] }) } };
    for (const rigs of [[], [animal], [person!, horse!, machine!], [person!, animal, machine!], [rail!, animal, person!, animal]]) {
      const begins: readonly number[] = rigs.map((_, body) => rigs.slice(0, body).reduce((sum, { links }) => sum + links.length, 0));
      const together = AutoMoviePhysicsClearancePreparing.prepare({
        links: rigs.flatMap(({ links, rig }, body) => links.map(({ id, parent }) => ({
          parent: parent < 0 ? -1 : begins[body]! + parent, line: null, solids: rig.links.find((link) => link.id === id)!.solids,
        }))),
      });
      const parts = rigs.map((rig) => AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: [rig] }));
      const bodies = AutoMoviePhysicsClearancePreparing.join({ parts: parts.map(({ value }) => value.bodies) });
      let visits = 0;
      const joined = AutoMovieKinematicsClearanceMeasuring.join({
        parts: parts.map((part) => ({ ...part, get value() { ++visits; return part.value; } })),
        bodies,
      });
      assert.equal(visits, parts.length);
      assert.equal(joined.value.bodies, bodies);
      assert.deepEqual(joined.value.bodies, together.value);
      assert.deepEqual([...joined.value.first], begins);
      assert.deepEqual(joined.value.rules.map((rules) => rules.length), rigs.map((rig) => (rig === rail ? 1 : 0)));
      assert.deepEqual(joined.success ? [] : joined.errors, together.success ? [] : together.errors);
      assert.equal(joined.success, !rigs.includes(animal));
      assert.deepEqual(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs }), joined);
    }
  });

  test("never clears overlapping spheres when allowed depth makes law.gap negative", (): void => {
    const unitSphere: IAutoMovieRig = {
      type: "rig", id: "unit", materials: [{ id: "steel", friction: 0.4 }], sites: [],
      links: [{
        id: "ball", mass: null,
        solids: [{ kind: "sphere", id: "round", material: "steel", radius: 1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }],
      }],
    };
    const played = run(0, {
      bodies: [
        { id: "post", rig: unitSphere, fixed: true },
        { id: "runner", rig: unitSphere, place: [[1, 0], 0, 0] },
      ],
      statements: [meets({ type: "solid", depth: 0.01 })],
    });
    const [found, ...others] = measure(played.movement);
    assert.equal(others.length, 0);
    assert.equal(found!.clearance.gap, -0.01);
    assert.equal(found!.clearance.answer, "below");
    near(found!.clearance.least, -1, 1e-6);
  });
});
