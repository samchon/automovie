import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieCompilerReader,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagedEvent,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { drawCurve } from "../internal/test/drawCurve";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { relateBodies } from "../internal/test/relateBodies";
import { standBodies } from "../internal/test/standBodies";
import { writeRest } from "../internal/test/writeRest";
import { AutoMovieKinematicsMotionPlaying } from "./AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsMotionWriting } from "./AutoMovieKinematicsMotionWriting";
import { AutoMovieKinematicsPhaseCut } from "./AutoMovieKinematicsPhaseCut";

const still: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** The frame of a link, or of the world for the body -1. */
const on = (body: number, link: number = body < 0 ? -1 : 0, transform: IAutoMovieRigidTransform = still): IAutoMovieResolvedFrame => ({
  type: "fixed", body, link, site: -1, transform,
});

/** Numbers from 0 to 1 that repeat with their seed. */
const drawing = (seed: number): (() => number) => {
  let state: number = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

const write = (
  { staging, schedule }: relateBodies.IRelated,
  pieces: readonly IAutoMovieResolvedPieces[],
  events: readonly IAutoMovieStagedEvent[] = [],
): IAutoMovieStagingResult<IAutoMovieStagedMotion> =>
  AutoMovieKinematicsMotionWriting.write({ staging, schedule, pieces, masses: [], loose: [], events });

/** A curve of one piece for each row of coefficients of each component. */
const curveOf = (kind: IAutoMovieStagedCurve["kind"], times: readonly number[], pieces: readonly (readonly (readonly number[])[])[]): IAutoMovieStagedCurve => ({
  kind, width: kind === "scalar" ? 1 : kind === "place" ? 3 : 4, times: Float64Array.from(times), coefficients: Float64Array.from(pieces.flat(2)),
});

/** The pieces of a curve between two of its knots. */
const partOf = (curve: IAutoMovieStagedCurve, first: number, last: number): IAutoMovieStagedCurve => ({
  ...curve, times: curve.times.slice(first, last + 1), coefficients: curve.coefficients.slice(4 * curve.width * first, 4 * curve.width * last),
});

const read = (motion: IAutoMovieStagedMotion): IAutoMovieCompilerReader<AutoMovieKinematicsMotionPlaying.IRead, IAutoMovieStagedSample>["read"] =>
  acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion })).read;

/** The frame of a link of a body in a sample. */
const frameIn = (sample: IAutoMovieStagedSample, body: number, link: number = 0): IAutoMovieRigidTransform => {
  const state = sample.bodies[body]!;
  if (state.type === "absent") throw new Error(`Body ${body} is absent.`);
  const [x, y, z, qx, qy, qz, qw] = Array.from(state.frames.subarray(7 * link, 7 * link + 7));
  return { position: { x: x!, y: y!, z: z! }, rotation: { x: qx!, y: qy!, z: qz!, w: qw! } };
};

describe("The written motion", (): void => {
  test("every body is placed over its whole time, a holder before what it holds", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(declared, 4));
      assert.deepEqual(motion.interval, { start: 0, end: 4 });
      motion.bodies.forEach((body) => {
        assert.equal(body.placements[0]?.interval.start, 0);
        assert.equal(body.placements.at(-1)?.interval.end, 4);
        body.placements.slice(1).forEach((placement, index) => assert.equal(placement.interval.start, body.placements[index]?.interval.end));
      });
      for (const order of motion.orders)
        for (const [index, body] of motion.bodies.entries())
          for (const placement of body.placements)
            if (placement.type === "held" && placement.interval.start < order.interval.end && placement.interval.end > order.interval.start)
              assert.ok(order.bodies.indexOf(placement.body) < order.bodies.indexOf(index));
    }
  });

  test("a motion that ends earlier covers its time and does not know what comes behind", (): void => {
    const [whole, part] = [acceptStaged(writeRest(PERSON_LIFTS_STAGING, 4)), acceptStaged(writeRest(PERSON_LIFTS_STAGING, 4, 0, 2))];
    assert.deepEqual(part.interval, { start: 0, end: 2 });
    part.bodies.forEach((body) => assert.equal(body.placements.at(-1)?.interval.end, 2));
    const secondOf = (motion: IAutoMovieStagedMotion): number | null | undefined =>
      motion.instants.find((one) => one.statement.path.at(-1) === "last")?.second;
    assert.equal(secondOf(whole), 4);
    assert.equal(secondOf(part), null);
  });

  test("equal motions have equal digests, and a millimetre changes one", (): void => {
    const digest = (shift: number): string => acceptStaged(writeRest(EXCAVATOR_DIGS_STAGING, 4, shift)).digest;
    assert.equal(digest(0), digest(0));
    assert.notEqual(digest(0), digest(0.001));
  });

  test("a body without curves for a part of its time is refused", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(EXCAVATOR_DIGS_STAGING));
    const seconds = Float64Array.from(staging.moments, (moment, index) => (index === 0 ? 0 : moment.second ?? 6));
    const schedule: IAutoMovieResolvedSchedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
    refuseStaged(AutoMovieKinematicsMotionWriting.write({ staging, schedule, pieces: [], masses: [], loose: [], events: [] }));
  });

  test("no piece changes, however many entries a movement was cut into", (): void => {
    const rigs: readonly IAutoMovieRig[] = [TWO_LEGGED_RIG, EXCAVATOR_RIG, FOUR_LEGGED_RIG, GROUND_RIG];
    for (let seed: number = 1; seed <= 12; ++seed) {
      const draw = drawing(seed);
      const related: relateBodies.IRelated = relateBodies({ bodies: rigs.map((rig) => ({ rig })), relations: [], end: 3 });
      const times: readonly number[] = [0, 0.3 + 0.2 * draw(), 1, 1.2 + draw(), 3];
      const drawn = rigs.map((_, body) => ({
        place: drawCurve(draw, "place", times), attitude: drawCurve(draw, "attitude", times),
        coordinates: related.staging.bodies[body]!.rig.coordinates.map(() => drawCurve(draw, "scalar", times)),
      }));
      const motion: IAutoMovieStagedMotion = acceptStaged(write(related, drawn.flatMap((own, body) => {
        const cuts: readonly number[] = [0, ...[1, 2, 3].filter(() => draw() < 0.5), 4];
        return cuts.slice(1).map((last, index): IAutoMovieResolvedPieces => {
          const cut = (curve: IAutoMovieStagedCurve): IAutoMovieStagedCurve => partOf(curve, cuts[index]!, last);
          return {
            body, holder: -1, interval: { start: times[cuts[index]!]!, end: times[last]! }, place: cut(own.place), attitude: cut(own.attitude),
            coordinates: own.coordinates.map(cut), still: new Float64Array(own.coordinates.length),
          };
        });
      })));
      assert.equal(new Set(motion.curves.map((curve) => curve.times)).size, 1);
      motion.bodies.forEach((body, number) => {
        const own = drawn[number]!;
        assert.equal(body.placements.length, 1);
        assert.deepEqual(motion.curves[body.placements[0]!.place], own.place);
        assert.deepEqual(motion.curves[body.placements[0]!.attitude], own.attitude);
        assert.deepEqual(Array.from(body.coordinates, (curve) => motion.curves[curve]), own.coordinates);
      });
    }
  });

  test("rest is a number, and a value that moves in the last of nine entries rests in one piece before", (): void => {
    const related: relateBodies.IRelated = relateBodies({ bodies: [{ rig: EXCAVATOR_RIG }], end: 9, relations: [] });
    const [root] = standBodies(related);
    const motion: IAutoMovieStagedMotion = acceptStaged(write(related, Array.from({ length: 9 }, (_, start) => ({
      ...root!, interval: { start, end: start + 1 },
      place: curveOf("place", [start, start + 1], [[[1, 0, 0, 0], [2, 0, 0, 0], [3, 0, 0, 0]]]),
      attitude: curveOf("attitude", [start, start + 1], [[[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]]]),
      coordinates: [null, null, curveOf("scalar", [start, start + 1], [[[7, 0, 0, 0]]]), start === 8 ? curveOf("scalar", [8, 9], [[[5, 0, 30, -20]]]) : null],
      still: Float64Array.of(0, -12, 0, 5),
    }))));
    const { coordinates, still: resting, placements } = motion.bodies[0]!;
    assert.deepEqual(Array.from(coordinates, (one) => one >= 0), [false, false, false, true]);
    assert.deepEqual(Array.from(resting), [0, -12, 7, 0]);
    assert.deepEqual(motion.curves[coordinates[3]!], curveOf("scalar", [0, 8, 9], [[[5, 0, 0, 0]], [[5, 0, 30, -20]]]));
    assert.deepEqual(placements.map((one) => one.interval), [{ start: 0, end: 9 }]);
    assert.deepEqual(Array.from(motion.curves[placements[0]!.place]!.times), [0, 9]);
  });

  test("equal curves have one number, and curves with starts of their own keep them", (): void => {
    const related: relateBodies.IRelated = relateBodies({ bodies: [{ rig: TWO_LEGGED_RIG }, { rig: TWO_LEGGED_RIG, id: "twin" }], relations: [], end: 2 });
    const count: number = related.staging.bodies[0]!.rig.coordinates.length;
    const bell = (index: number): IAutoMovieStagedCurve => drawCurve(drawing(index + 1), "scalar", [0.05 * index, 0.05 * index + 0.2, 0.05 * index + 0.5, 0.05 * index + 0.8]);
    const pieces: readonly IAutoMovieResolvedPieces[] = standBodies(related, [still, still]);
    const motion: IAutoMovieStagedMotion = acceptStaged(write(related, pieces.map((one) => ({ ...one, coordinates: Array.from({ length: count }, (_, index) => bell(index)) }))));
    assert.deepEqual(motion.bodies[0]!.coordinates, motion.bodies[1]!.coordinates);
    assert.equal(new Set(motion.bodies[0]!.coordinates).size, count);
    assert.equal(new Set(Array.from(motion.bodies[0]!.coordinates, (one) => motion.curves[one]!.times)).size, count);
    assert.equal(motion.bodies[0]!.placements[0]!.place, motion.bodies[1]!.placements[0]!.place);
    assert.equal(motion.curves.length, count + 2);
  });

  test("consecutive pieces of an attitude lie on one side, and none of them turns the body differently", (): void => {
    for (const cuts of [[0, 4], [0, 1, 2, 4], [0, 2, 3, 4]]) {
      const related: relateBodies.IRelated = relateBodies({ bodies: [{ rig: GROUND_RIG }], relations: [], end: 2 });
      const [root] = standBodies(related);
      const whole: IAutoMovieStagedCurve = drawCurve(drawing(7), "attitude", [0, 0.4, 0.9, 1.5, 2]);
      const flipped: IAutoMovieStagedCurve = { ...whole, coefficients: whole.coefficients.map((one, index) => (Math.floor(index / 16) % 2 ? 0 - one : one)) };
      const motion: IAutoMovieStagedMotion = acceptStaged(write(related, cuts.slice(1).map((last, index) => ({
        ...root!, interval: { start: whole.times[cuts[index]!]!, end: whole.times[last]! }, attitude: partOf(flipped, cuts[index]!, last),
        place: root!.place && curveOf("place", [whole.times[cuts[index]!]!, whole.times[last]!], [[[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]]),
      }))));
      assert.deepEqual(motion.curves[motion.bodies[0]!.placements[0]!.attitude], whole);
    }
  });

  test("a holder stands before what it holds in every random forest", (): void => {
    for (let seed: number = 1; seed <= 40; ++seed) {
      const draw = drawing(seed);
      const count: number = 1 + Math.floor(12 * draw());
      const ranks: readonly number[] = Array.from({ length: count }, (_, index) => index).sort((a, b) => ((a * 7 + seed) % 13) - ((b * 7 + seed) % 13) || a - b);
      const related: relateBodies.IRelated = relateBodies({
        end: 3, bodies: ranks.map((_, index) => ({ rig: GROUND_RIG, id: `b-${index}` })),
        relations: ranks.slice(1).flatMap((body, index) => [0, 1, 2].flatMap((start) =>
          draw() < 0.7 ? [{ id: `r-${index}-${start}`, a: on(ranks[Math.floor(draw() * (index + 1))]!), b: on(body), from: start, to: start + 1, lead: 1 }] : [])),
      });
      const motion: IAutoMovieStagedMotion = acceptStaged(write(related, standBodies(related)));
      for (const { interval, bodies } of motion.orders)
        for (const [number, body] of motion.bodies.entries())
          for (const placement of body.placements)
            if (placement.type === "held" && placement.interval.start < interval.end && interval.start < placement.interval.end)
              assert.ok(bodies.indexOf(placement.body) < bodies.indexOf(number));
      const sample: IAutoMovieStagedSample = read(motion)({ second: 1.5 });
      motion.bodies.forEach((_, number) => assert.ok(Math.abs(frameIn(sample, number).position.x - number) < 1e-12));
    }
  });

  test("a jump needs an event of the same body and second, and only a change moves it at once", (): void => {
    const jumping = (value: number, rate: number, changes: relateBodies.IProps["changes"], contact: number | null): IAutoMovieStagingResult<IAutoMovieStagedMotion> => {
      const related: relateBodies.IRelated = relateBodies({
        end: 2, bodies: [{ rig: GROUND_RIG }, { rig: GROUND_RIG, id: "other" }], changes: changes ?? [],
        relations: contact === null ? [] : [{ id: "touch", a: on(-1), b: on(contact), from: 1, lead: 0.5 }],
      });
      const [own] = standBodies(related, [still, still]);
      const others = standBodies(related, [still, still]).filter((one) => one.body === 1);
      return write(related, [...others, {
        ...own!, interval: { start: 0, end: 2 }, attitude: curveOf("attitude", [0, 2], [[[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]]]),
        place: curveOf("place", [0, 1, 2], [[[0, 1, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], [[1 + value, 1 + rate, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]]),
      }]);
    };
    const change = (body: number): relateBodies.IProps["changes"] => [{ id: "swaps", second: 1, bodies: [body] }];
    acceptStaged(jumping(0, 0, [], null));
    for (const answer of [jumping(0.001, 0, [], null), jumping(0.001, 0, [], 0), jumping(0.001, 0, change(1), null), jumping(0, 0.01, [], null), jumping(0, 0.01, [], 1), jumping(0, 0.01, change(1), null)]) {
      const [found, ...more] = refuseStaged(answer);
      assert.equal(more.length, 0);
      assert.equal(found?.kind, "conflict");
      assert.deepEqual(found?.segments, ["bodies", 0]);
      assert.equal((found?.value as readonly number[])[0], 1);
    }
    acceptStaged(jumping(0.001, 0, change(0), null));
    acceptStaged(jumping(0, 0.01, change(0), null));
    acceptStaged(jumping(0, 0.01, [], 0));
  });

  test("a box that falls strikes at its own second and not at that of a picture", (): void => {
    const g: number = 9.81;
    const second: number = Math.sqrt((2 * 1.25) / g);
    const related: relateBodies.IRelated = relateBodies({
      end: 1, bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: GROUND_RIG, id: "box" }], relations: [{ id: "lands", a: on(0), b: on(1), from: 2 }],
    });
    const [ground, box] = standBodies(related, [still, still]);
    const falls = (times: readonly number[], rebound: number): IAutoMovieResolvedPieces => ({
      ...box!, place: curveOf("place", times, times.slice(1).map((_, piece) =>
        [[0, 0, 0, 0], piece ? [1.25 - (g / 2) * second * second, rebound, -g / 2, 0] : [1.25, 0, -g / 2, 0], [0, 0, 0, 0]])),
    });
    const impact: IAutoMovieStagedEvent = {
      second, statement: { path: ["lands"], passes: [] }, kind: "impact", bodies: Int32Array.of(0, 1), relation: -1,
      normal: { x: 0, y: 1, z: 0 }, point: { x: 0, y: 0, z: 0 }, impulse: { x: 0, y: 6, z: 0 }, speed: g * second,
    };
    assert.equal(second.toFixed(6), "0.504819");
    const motion: IAutoMovieStagedMotion = acceptStaged(write(related, [ground!, falls([0, second, 1], 1.5)], [impact]));
    const speed = (side: "left" | "right"): number => {
      const state = read(motion)({ second, side, rates: true }).bodies[1]!;
      return state.type === "present" ? state.velocities![1]! : NaN;
    };
    assert.ok(Math.abs(speed("left") + 4.952) < 5e-4);
    assert.equal(speed("right"), 1.5);
    assert.deepEqual(motion.events.map((one) => one.kind), ["impact"]);
    const [inside] = refuseStaged(write(related, [ground!, falls([0, 1], 0)], [impact]));
    assert.equal(inside?.value, second);
    assert.equal(refuseStaged(write(related, [ground!, falls([0, second, 1], 1.5)])).length, 1);
    assert.equal(refuseStaged(write(related, [ground!, falls([0, second, 1], 1.5)], [{ ...impact, kind: "change" }]))[0]?.kind, "conflict");
  });

  test("the shares of two holders that follow each other sum to the whole", (): void => {
    const related: relateBodies.IRelated = relateBodies({
      end: 3, bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: EXCAVATOR_RIG }, { rig: EXCAVATOR_RIG, id: "second" }, { rig: GROUND_RIG, id: "beam" }],
      relations: [
        { id: "one-stands", a: on(0), b: on(1) }, { id: "two-stands", a: on(0), b: on(2) },
        { id: "one", a: on(1, 4), b: on(3), to: 1.5 }, { id: "two", a: on(2, 4), b: on(3), from: 1 },
      ],
    });
    const motion: IAutoMovieStagedMotion = acceptStaged(write(related, standBodies(related)));
    const leads: readonly IAutoMovieStagedCurve[] = motion.relations.slice(2).map((one) => motion.curves[one.lead]!);
    assert.deepEqual(motion.relations.map((one) => one.lead >= 0), [false, false, true, true]);
    assert.deepEqual(leads.map((one) => Array.from(one.times)), [[0, 1, 1.5], [1, 1.5, 3]]);
    const share = (curve: IAutoMovieStagedCurve, piece: number, u: number): number =>
      curve.coefficients.subarray(4 * piece, 4 * piece + 4).reduceRight((sum, one) => sum * u + one, 0);
    for (let index: number = 0; index <= 100; ++index) {
      const [one, two] = [share(leads[0]!, 1, index / 200), share(leads[1]!, 0, index / 200)];
      assert.ok(Math.abs(one + two - 1) < 1e-14 && two >= 0 && two <= 1);
      assert.ok(Math.abs(two - (3 - index / 50) * (index / 100) ** 2) < 1e-14);
    }
    assert.deepEqual(motion.bodies[3]!.placements.map((one) => one.type), ["held", "free", "held"]);
  });

  test("relations, instants and bodies tell what they do, in order of time", (): void => {
    const related: relateBodies.IRelated = relateBodies({
      end: 4, bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: TWO_LEGGED_RIG }, { rig: FOUR_LEGGED_RIG, from: 1, to: 3 }],
      relations: [
        { id: "z-stands", a: on(0, 0, { position: { x: 1, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 } }), b: on(1), to: 2, meet: "surfaces" },
        { id: "a-stands", a: on(0), b: on(1), from: 2 },
        { id: "never", a: on(0), b: on(1), from: NaN },
      ],
      instants: { half: 2, open: NaN }, changes: [{ id: "swaps", second: 2.5, bodies: [1] }],
    });
    const motion: IAutoMovieStagedMotion = acceptStaged(write(related, standBodies(related)));
    assert.deepEqual(motion.events.map((one) => [one.second, one.kind, one.statement.path[0], Array.from(one.bodies), one.relation]), [
      [0, "begin", "z-stands", [0, 1], 0], [1, "change", undefined, [2], -1], [2, "begin", "a-stands", [0, 1], 1], [2, "instant", "half", [], -1],
      [2, "end", "z-stands", [0, 1], 0], [2.5, "change", "swaps", [1], -1], [3, "change", undefined, [2], -1],
    ]);
    const [first] = motion.events;
    assert.deepEqual(first?.point, { x: 1, y: 0.5, z: 0 });
    assert.ok(first?.normal && Math.abs(first.normal.x + 1) < 1e-12 && Math.abs(first.normal.y) < 1e-12);
    assert.equal(motion.events[2]?.normal, null);
    assert.deepEqual(motion.instants.map((one) => [one.statement.path[0], one.second]), [["half", 2], ["open", null]]);
    assert.deepEqual(motion.bodies.map((one) => one.exists), [[{ start: 0, end: 4 }], [{ start: 0, end: 4 }], [{ start: 1, end: 3 }]]);
    assert.deepEqual(motion.orders.map((one) => Array.from(one.bodies)), [[0, 1], [0, 1, 2], [0, 1]]);
  });

  test("one pose without length is a motion", (): void => {
    for (const rig of [TWO_LEGGED_RIG, FOUR_LEGGED_RIG, EXCAVATOR_RIG]) {
      const related: relateBodies.IRelated = relateBodies({ end: 0, bodies: [{ rig: GROUND_RIG, fixed: true }, { rig }], relations: [{ id: "stands", a: on(0), b: on(1) }] });
      const motion: IAutoMovieStagedMotion = acceptStaged(write(related, standBodies(related)));
      motion.curves.forEach((curve) => assert.deepEqual(Array.from(curve.times), [0, 1]));
      assert.deepEqual(motion.orders, [{ interval: { start: 0, end: 0 }, bodies: Int32Array.of(0, 1) }]);
      for (const second of [-1, 0, 5]) assert.equal(frameIn(read(motion)({ second, side: "left" }), 1).position.x, 1);
    }
  });

  test("all faults of a request are named at once, by body", (): void => {
    const related: relateBodies.IRelated = relateBodies({
      end: 2, bodies: [{ rig: EXCAVATOR_RIG }, { rig: GROUND_RIG }, { rig: TWO_LEGGED_RIG }, { rig: FOUR_LEGGED_RIG }], relations: [{ id: "holds", a: on(0, 1), b: on(3), lead: 1 }],
    });
    const [first, second, third, fourth] = standBodies(related);
    const span = (start: number, end: number): { readonly interval: IAutoMovieMotionInterval } => ({ interval: { start, end } });
    const found = refuseStaged(write(related, [
      { ...first!, ...span(0, 1) }, { ...first!, ...span(1.5, 2) }, { ...second!, ...span(0, 1.5) }, { ...second!, ...span(1, 2) },
      { ...third!, place: null }, { ...fourth!, holder: -1 },
    ]));
    assert.deepEqual(found.map((one) => [one.kind, one.segments[1], one.value]), [
      ["missing", 0, [1, 1.5]], ["conflict", 1, [1, 1.5]], ["missing", 2, [0, 2]], ["conflict", 3, [-1, 0]],
    ]);
    assert.deepEqual(refuseStaged(write(related, [{ ...first!, body: 9 }])).map((one) => [one.kind, one.value]), [["reference", 9]]);
  });

  test("names decide nothing", (): void => {
    const build = (name: (index: number) => string): IAutoMovieStagedMotion => {
      const related: relateBodies.IRelated = relateBodies({
        end: 2, bodies: [TWO_LEGGED_RIG, FOUR_LEGGED_RIG, EXCAVATOR_RIG].map((rig, index) => ({ rig, id: name(index) })),
        relations: [{ id: name(3), a: on(0, 2), b: on(1), lead: 1 }, { id: name(4), a: on(1, 1), b: on(2), from: 0.5, lead: 1 }],
      });
      return acceptStaged(write(related, standBodies(related)));
    };
    const strip = ({ curves, orders, relations, bodies, events }: IAutoMovieStagedMotion): unknown => ({
      curves, orders, relations: relations.map(({ statement: _, ...one }) => one), bodies: bodies.map(({ id: _, ...one }) => one),
      events: events.map(({ statement: _, ...one }) => one),
    });
    assert.deepEqual(strip(build((index) => `m${index}`)), strip(build((index) => `m${index}x#${index * 7919}`)));
  });

  test("a crate goes from a hook to the bed of a truck that drives off", (): void => {
    const related: relateBodies.IRelated = relateBodies({
      end: 5, bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: EXCAVATOR_RIG }, { rig: GROUND_RIG, id: "truck" }, { rig: GROUND_RIG, id: "crate" }],
      relations: [
        { id: "stands", a: on(0), b: on(1) }, { id: "hangs", a: on(1, 4), b: on(3), to: 2.5, lead: 1 }, { id: "lies", a: on(2), b: on(3), from: 2.5, lead: 1 },
      ],
    });
    const lowers: IAutoMovieStagedCurve = curveOf("scalar", [0, 2], [[[0, 0, 15, -5]]]);
    const drives: IAutoMovieStagedCurve = curveOf("place", [0, 3, 5], [[[0, 0, 0, 0], [0, 0, 0, 0], [9, 0, 0, 0]], [[0, 0, 0.5, 0], [0, 0, 0, 0], [9, 0, 0, 0]]]);
    const stated: readonly IAutoMovieResolvedPieces[] = standBodies(related);
    const moved: readonly IAutoMovieResolvedPieces[] = stated.filter((one) => one.body < 3).map((one) => ({
      ...one, ...(one.body === 1 ? { coordinates: one.coordinates.map((_, index) => (index === 1 ? lowers : null)) } : {}), ...(one.body === 2 ? { place: drives } : {}),
    }));
    const alone: relateBodies.IRelated = {
      ...related, staging: { ...related.staging, bodies: related.staging.bodies.slice(0, 3), statements: related.staging.statements.slice(0, 1) },
      schedule: { ...related.schedule, phases: related.schedule.phases.map((phase) => ({ ...phase, relations: Int32Array.of(0) })) },
    };
    const carriers = read(acceptStaged(write(alone, moved)));
    const hang: IAutoMovieRigidTransform = { position: { x: 0, y: -1.2, z: 0.3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const landed: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(frameIn(carriers({ second: 2.5 }), 1, 4))(hang);
    const lie: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareRelative(frameIn(carriers({ second: 2.5 }), 2))(landed);
    const crate = (one: IAutoMovieResolvedPieces, { position, rotation }: IAutoMovieRigidTransform): IAutoMovieResolvedPieces => ({
      ...one,
      place: curveOf("place", [one.interval.start, one.interval.end], [[position.x, position.y, position.z].map((value) => [value, 0, 0, 0])]),
      attitude: curveOf("attitude", [one.interval.start, one.interval.end], [[rotation.x, rotation.y, rotation.z, rotation.w].map((value) => [value, 0, 0, 0])]),
    });
    const motion: IAutoMovieStagedMotion = acceptStaged(write(related, [
      ...moved, ...stated.filter((one) => one.body === 3).map((one, index) => crate(one, index ? lie : hang)),
    ]));
    assert.deepEqual(motion.bodies[3]!.placements.map((one) => (one.type === "held" ? [one.body, one.link, one.relation] : null)), [[1, 4, 1], [2, 0, 2]]);
    const at = (second: number, side: "left" | "right" = "right"): IAutoMovieRigidTransform["position"] => frameIn(read(motion)({ second, side }), 3).position;
    assert.ok(Math.abs(at(5).x - at(3).x - 2) < 1e-12);
    assert.ok(Math.abs(at(2.5, "left").y - at(2.5).y) < 1e-12 && Math.abs(at(2.5, "left").z - at(2.5).z) < 1e-12);
    assert.ok(at(0).y - at(2).y > 0.5);
    assert.deepEqual(motion.events.filter((one) => one.second === 2.5).map((one) => [one.kind, one.statement.path[0]]), [["end", "hangs"], ["begin", "lies"]]);
  });
});
