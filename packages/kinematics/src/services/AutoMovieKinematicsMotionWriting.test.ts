import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieCompilerReader,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedMass,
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

import { CLOTHED_RIG } from "../internal/test/CLOTHED_RIG";
import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { carryMotion } from "../internal/test/carryMotion";
import { drapeBody } from "../internal/test/drapeBody";
import { drawCurve } from "../internal/test/drawCurve";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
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
  more: Partial<Pick<AutoMovieKinematicsMotionWriting.IProps, "masses" | "loose" | "end">> = {},
): IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion> =>
  AutoMovieKinematicsMotionWriting.write({ staging, schedule, pieces, masses: [], loose: [], events, ...more });

/** A curve of one piece for each row of coefficients of each component. */
const curveOf = (kind: IAutoMovieStagedCurve["kind"], times: readonly number[], pieces: readonly (readonly (readonly number[])[])[]): IAutoMovieStagedCurve => ({
  kind, width: kind === "scalar" ? 1 : kind === "place" ? 3 : 4, times: Float64Array.from(times), coefficients: Float64Array.from(pieces.flat(2)),
});

/** The six numbers of each axis of a vector of a common mass. Those that are left out are 0. */
const numbersOf = (...axes: readonly (readonly number[])[]): Float64Array =>
  Float64Array.from(axes.flatMap((own) => Array.from({ length: 6 }, (_, index) => own[index] ?? 0)));

/** The pieces of a curve between two of its knots. */
const partOf = (curve: IAutoMovieStagedCurve, first: number, last: number): IAutoMovieStagedCurve => ({
  ...curve, times: curve.times.slice(first, last + 1), coefficients: curve.coefficients.slice(4 * curve.width * first, 4 * curve.width * last),
});

const read = (motion: IAutoMovieStagedMotion): IAutoMovieCompilerReader<AutoMovieKinematicsMotionPlaying.IRead, IAutoMovieStagedSample>["read"] =>
  acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion })).read;

/** The findings of an answer whose motion is played all the same. */
const tell = (answer: ReturnType<typeof AutoMovieKinematicsMotionWriting.write>): ReturnType<typeof refuseStaged> => {
  const { start, end } = answer.value.interval;
  const play = read(answer.value);
  for (const share of [0, 0.3, 0.7, 1])
    play({ second: start + share * (end - start) }).bodies.forEach((body, number) => {
      if (body.type === "present") assert.ok(body.frames.every(Number.isFinite), `Body ${number}`);
    });
  return refuseStaged(answer);
};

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

  test("a body without curves stays at its start, and that is told", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(EXCAVATOR_DIGS_STAGING));
    const seconds = Float64Array.from(staging.moments, (moment, index) => (index === 0 ? 0 : moment.second ?? 6));
    const schedule: IAutoMovieResolvedSchedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
    const found = tell(AutoMovieKinematicsMotionWriting.write({ staging, schedule, pieces: [], masses: [], loose: [], events: [] }));
    assert.deepEqual(found.filter((one) => one.segments.length === 2).map((one) => [one.kind, one.segments]), staging.bodies.map((_, body) => ["missing", ["bodies", body]]));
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
    const bell = (index: number): IAutoMovieStagedCurve => {
      const draw = drawing(index + 1);
      const keys = [0, 0.2, 0.5, 0.8].map((after) => ({ second: 0.05 * index + after, value: 60 * (draw() - 0.5) }));
      return curveOf("scalar", keys.map(({ second }) => second), keys.slice(1).map(({ second, value }, piece) => {
        const from = keys[piece]!;
        const [seconds, way] = [second - from.second, value - from.value];
        return [[from.value, 0, (3 * way) / (seconds * seconds), (-2 * way) / (seconds * seconds * seconds)]];
      }));
    };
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
    const jumping = (value: number, rate: number, changes: relateBodies.IProps["changes"], contact: number | null): IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion> => {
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
      const [found, ...more] = tell(answer);
      assert.equal(more.length, 0);
      assert.equal(found?.kind, "conflict");
      assert.deepEqual(found?.segments, ["bodies", 0]);
      assert.equal((found?.value as readonly number[])[0], 1);
    }
    // The jump is played as it was stated.
    const jumped = read(jumping(0.25, 0, [], null).value);
    assert.deepEqual((["left", "right"] as const).map((side) => frameIn(jumped({ second: 1, side }), 0).position.x), [1, 1.25]);
    acceptStaged(jumping(0.001, 0, change(0), null));
    acceptStaged(jumping(0, 0.01, change(0), null));
    acceptStaged(jumping(0, 0.01, [], 0));
    // Two rates that lie nearer than the tolerance of 5 mm for each second are one.
    acceptStaged(jumping(0, 0.0049, [], null));
  });

  test("a movement that is stated for a part of the time starts and ends at rest, or an event says why not", (): void => {
    const moving = (piece: readonly number[], second: number | null): IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion> => {
      const related: relateBodies.IRelated = relateBodies({
        end: 2, bodies: [{ rig: GROUND_RIG }], relations: [], changes: second === null ? [] : [{ id: "swaps", second, bodies: [0] }],
      });
      const [own] = standBodies(related, [still]);
      return write(related, [{ ...own!, place: curveOf("place", [0.5, 1.5], [[piece, [0, 0, 0, 0], [0, 0, 0, 0]]]) }]);
    };
    acceptStaged(moving([0, 0, 3, -2], null));
    // The first movement begins with 1 m/s and ends at rest, the second one does the reverse.
    for (const [piece, second] of [[[0, 1, -0.5, 0], 0.5], [[0, 0, 0.5, 0], 1.5]] as const) {
      const [found, ...more] = tell(moving(piece, null));
      assert.equal(more.length, 0);
      assert.equal(found?.kind, "conflict");
      assert.equal((found?.value as readonly number[])[0], second);
      acceptStaged(moving(piece, second));
    }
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
    const [inside] = tell(write(related, [ground!, falls([0, 1], 0)], [impact]));
    assert.equal(inside?.value, second);
    assert.equal(tell(write(related, [ground!, falls([0, second, 1], 1.5)])).length, 1);
    assert.equal(tell(write(related, [ground!, falls([0, second, 1], 1.5)], [{ ...impact, kind: "change" }]))[0]?.kind, "conflict");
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
    const answer = write(related, [
      { ...first!, ...span(0, 1) }, { ...first!, ...span(1.5, 2) }, { ...second!, ...span(0, 1.5) }, { ...second!, ...span(1, 2) },
      { ...third!, place: null }, { ...fourth!, holder: -1 },
    ]);
    assert.deepEqual(tell(answer).map((one) => [one.kind, one.segments[1], one.value]), [
      ["missing", 0, [1, 1.5]], ["conflict", 1, [1, 1.5]], ["missing", 2, [0, 2]], ["conflict", 3, [-1, 0]],
    ]);
    assert.deepEqual(answer.value.bodies.map((body) => [body.placements[0]!.interval.start, body.placements.at(-1)!.interval.end]), [[0, 2], [0, 2], [0, 2], [0, 2]]);
    assert.deepEqual(tell(write(related, [{ ...first!, body: 9 }, first!, second!, third!, fourth!])).map((one) => [one.kind, one.value]), [["reference", 9]]);
  });

  test("a gap keeps the last pose, of two movements the first one counts, and a ring is opened", (): void => {
    const related: relateBodies.IRelated = relateBodies({ end: 4, bodies: [{ rig: GROUND_RIG }], relations: [] });
    const [own] = standBodies(related, [still]);
    const along = (start: number, end: number, first: number, last: number): IAutoMovieResolvedPieces => {
      const [seconds, way] = [end - start, last - first];
      return {
        ...own!, interval: { start, end },
        place: curveOf("place", [start, end], [[[first, 0, (3 * way) / seconds ** 2, (-2 * way) / seconds ** 3], [0, 0, 0, 0], [0, 0, 0, 0]]]),
        attitude: curveOf("attitude", [start, end], [[[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]]]),
      };
    };
    const xs = (answer: ReturnType<typeof write>, seconds: readonly number[]): readonly number[] => seconds.map((second) => frameIn(read(answer.value)({ second }), 0).position.x);
    const near = (found: readonly number[], wanted: readonly number[]): boolean => found.length === wanted.length && found.every((one, index) => Math.abs(one - wanted[index]!) < 1e-12);

    const gap = write(related, [along(0, 1, 0, 2), along(3, 4, 2, 5)]);
    assert.deepEqual(tell(gap).map((one) => [one.kind, one.value]), [["missing", [1, 3]]]);
    assert.ok(near(xs(gap, [0, 0.5, 1, 2, 2.9, 3.5, 4]), [0, 1, 2, 2, 2, 3.5, 5]));

    const late = write(related, [along(1, 3, 2, 4)]);
    assert.deepEqual(tell(late).map((one) => [one.kind, one.value]), [["missing", [0, 1]], ["missing", [3, 4]]]);
    assert.ok(near(xs(late, [0, 0.9, 2, 3, 4]), [2, 2, 3, 4, 4]));

    // The later movement goes from 0 to 4 between 1 s and 4 s, and counts from 2 s on.
    const twice = write(related, [along(0, 2, 0, 1), along(1, 4, 0, 4)]);
    assert.deepEqual(tell(twice).filter((one) => (one.value as readonly number[]).length === 2 && one.reason.includes("Two movements")).map((one) => [one.kind, one.value]), [["conflict", [1, 2]]]);
    const later = (second: number): number => 4 * (3 - (2 * (second - 1)) / 3) * ((second - 1) / 3) ** 2;
    assert.ok(near(xs(twice, [1, 1.9999, 2, 3, 4]), [0.5, (3 - 1.9999) * (1.9999 / 2) ** 2, later(2), later(3), 4]));

    const ring: relateBodies.IRelated = relateBodies({
      end: 2, bodies: [{ rig: GROUND_RIG }, { rig: GROUND_RIG, id: "other" }],
      relations: [{ id: "one", a: on(0), b: on(1), lead: 1 }, { id: "two", a: on(1), b: on(0), lead: 1 }],
    });
    const bare: relateBodies.IRelated = { ...ring, schedule: { ...ring.schedule, phases: ring.schedule.phases.map((phase) => ({ ...phase, relations: new Int32Array(0) })) } };
    const held = write({ ...ring, schedule: ring.schedule }, standBodies(bare).map((one) => ({ ...one, holder: 1 - one.body })));
    const cycles = tell(held).filter((one) => one.kind === "cycle");
    assert.deepEqual(cycles.map((one) => one.value), [[0, 1]]);
    assert.deepEqual(held.value.bodies.map((body) => body.placements.map((one) => one.type)), [["held"], ["free"]]);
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

  test("a movement that comes again is stored once, and a jump in it needs an event in each pass", (): void => {
    const related: relateBodies.IRelated = relateBodies({ end: 7.5, bodies: [{ rig: EXCAVATOR_RIG }], relations: [] });
    const [root] = standBodies(related);
    const swung = (curve: IAutoMovieStagedCurve): readonly IAutoMovieResolvedPieces[] => [{ ...root!, coordinates: root!.coordinates.map((_, index) => (index === 1 ? curve : null)) }];
    // The same rate at both ends and a gain of 6.875 in each pass.
    const smooth: IAutoMovieStagedCurve = { ...curveOf("scalar", [0, 0.25], [[[0, 40, -150, 400]]]), repeats: { count: 30, rise: Float64Array.of(6.875) } };
    const motion: IAutoMovieStagedMotion = acceptStaged(write(related, swung(smooth)));
    assert.deepEqual(motion.curves[motion.bodies[0]!.coordinates[1]!], smooth);

    for (const period of [0.5, 0.7]) {
      const half: number = period / 2;
      const count: number = Math.floor(7.5 / period);
      const jagged: IAutoMovieStagedCurve = { ...curveOf("scalar", [0, half, period], [[[0, 10, 0, 0]], [[10 * half, -10, 0, 0]]]), repeats: { count, rise: Float64Array.of(0) } };
      const knots: readonly number[] = Array.from({ length: count }, (_, pass) => [
        AutoMovieGeometryCubicPieceOperations.curveKnotSecond(jagged.times, 1, pass),
        // A pass ends where the next one begins. Behind the last one the curve keeps its value, so its end changes the rate too.
        pass < count - 1 ? AutoMovieGeometryCubicPieceOperations.curveKnotSecond(jagged.times, 0, pass + 1) : AutoMovieGeometryCubicPieceOperations.curveKnotSecond(jagged.times, 2, pass),
      ]).flat();
      const strikes = knots.filter((second) => second < 7.5).map((second): IAutoMovieStagedEvent => ({
        second, statement: { path: ["taps"], passes: [] }, kind: "impact", bodies: Int32Array.of(0), relation: -1, normal: null, point: null, impulse: null, speed: 0.1,
      }));
      const written: IAutoMovieStagedMotion = acceptStaged(write(related, swung(jagged), strikes));
      assert.deepEqual(written.curves[written.bodies[0]!.coordinates[1]!], jagged);
      const aside: number = strikes[4]!.second;
      const moved = strikes.map((one, index) => (index === 4 ? { ...one, second: aside + 2 ** -51 } : one));
      assert.ok(moved[4]!.second > aside);
      const found = refuseStaged(write(related, swung(jagged), moved));
      assert.ok(found.length > 0 && found.every((one) => one.kind === "conflict"));
      assert.ok(found.some((one) => Array.isArray(one.value) && one.value[0] === aside));
    }
  });

  test("a motion that ends earlier has the bits of the whole one up to there", (): void => {
    for (let seed: number = 1; seed <= 20; ++seed) {
      const draw = drawing(seed);
      const related: relateBodies.IRelated = relateBodies({
        end: 3,
        bodies: [
          { rig: EXCAVATOR_RIG }, { rig: FOUR_LEGGED_RIG }, { rig: GROUND_RIG, fixed: true }, { rig: GROUND_RIG, id: "table", fixed: true },
          { rig: GROUND_RIG, id: "plate" }, { rig: TWO_LEGGED_RIG, from: 2, to: 2.6 },
        ],
        relations: [
          { id: "rides", a: on(0, 4), b: on(1), lead: 1 }, { id: "lies", a: on(2), b: on(4), to: 1.4 },
          { id: "moves", a: on(3), b: on(4), from: 1, to: 2.2 }, { id: "late", a: on(2), b: on(4), from: 2.5 },
        ],
        instants: { half: 1.5, open: NaN },
      });
      const times: readonly number[] = [0, 0.2 + 0.3 * draw(), 1.1, 1.3 + draw(), 3];
      const again: IAutoMovieStagedCurve = { ...curveOf("scalar", [0, 0.5], [[[0, 12, -12, 16]]]), repeats: { count: 6, rise: Float64Array.of(5) } };
      const drawn = [0, 1].map((body) => ({
        place: drawCurve(draw, "place", times), attitude: drawCurve(draw, "attitude", times),
        coordinates: related.staging.bodies[body]!.rig.coordinates.map((_, index) => (index === 0 ? again : drawCurve(draw, "scalar", times))),
      }));
      const pieces: readonly IAutoMovieResolvedPieces[] = standBodies(related).map((one) => (one.body < 2 ? { ...one, ...drawn[one.body]! } : one));
      const whole: IAutoMovieStagedMotion = acceptStaged(write(related, pieces));
      const inWhole = read(whole);
      for (const end of [1.1, ...Array.from({ length: 5 }, () => 0.05 + 2.9 * draw())]) {
        const part: IAutoMovieStagedMotion = acceptStaged(write(related, pieces, [], { end }));
        const inPart = read(part);
        assert.deepEqual(part.interval, { start: 0, end });
        for (let index: number = 1; index <= 50; ++index) {
          const [second, side] = index === 50 ? ([end, "left"] as const) : ([(end * index) / 50, index % 2 ? "right" : "left"] as const);
          assert.deepEqual(inPart({ second, side, rates: true }).bodies, inWhole({ second, side, rates: true }).bodies);
        }
        const begins: readonly number[] = [
          ...part.relations.map((one) => one.interval.start), ...part.orders.map((one) => one.interval.start),
          ...part.bodies.flatMap((body) => [...body.exists, ...body.placements.map((one) => one.interval)]).map((one) => one.start),
        ];
        assert.ok(begins.every((start) => start < end));
        assert.deepEqual(part.events.filter((one) => one.second < end), whole.events.filter((one) => one.second < end));
        assert.ok(part.events.every((one) => one.kind !== "end" || one.second === 1.4 || one.second === 2.2));
        assert.deepEqual(part.instants.map((one) => one.second), [end >= 1.5 ? 1.5 : null, null]);
        for (const relation of part.relations) {
          const lead = ({ curves }: IAutoMovieStagedMotion, number: number): readonly number[] => (number < 0 ? [1] : evaluateStagedCurve(curves[number], 0.999 * end));
          assert.deepEqual(lead(part, relation.lead), lead(whole, whole.relations.find((one) => one.statement === relation.statement)!.lead));
        }
        assert.notEqual(part.digest, whole.digest);
      }
      assert.deepEqual(acceptStaged(write(related, pieces, [], { end: 3 })), whole);
    }
  });

  test("an end asks nothing of what lies behind it, and lies in the time of the staging", (): void => {
    const related: relateBodies.IRelated = relateBodies({ end: 3, bodies: [{ rig: GROUND_RIG }], relations: [] });
    const short: readonly IAutoMovieResolvedPieces[] = standBodies(related).map((one) => ({ ...one, interval: { start: 0, end: 2 } }));
    acceptStaged(write(related, short, [], { end: 2 }));
    assert.deepEqual(tell(write(related, short, [], { end: 2.1 })).map((one) => [one.kind, one.value]), [["missing", [2, 2.1]]]);
    for (const [end, nearest] of [[-1, 0], [3.001, 3], [NaN, 3]] as const) {
      const outside = write(related, standBodies(related), [], { end });
      assert.deepEqual(tell(outside).map((one) => one.kind), ["range"]);
      assert.deepEqual(outside.value.interval, { start: 0, end: nearest });
    }
    const first: IAutoMovieStagedMotion = acceptStaged(write(related, short, [], { end: 0 }));
    assert.deepEqual(first.bodies[0]!.placements.map((one) => one.interval), [{ start: 0, end: 0 }]);
    assert.equal(Math.abs(frameIn(read(first)({ second: 0 }), 0).position.x), 0);
  });

  test("a load is given back by its curves, on whichever side it was stated and however its axes turn", (): void => {
    const [weight, omega] = [80 * 9.81, 30];
    const spins = (seconds: number): readonly (readonly number[])[] => {
      const [angle, rate] = [(omega * seconds * Math.PI) / 360, (omega * Math.PI) / 360];
      return [[Math.sin(angle), rate * Math.cos(angle)], [0, 0], [0, 0], [Math.cos(angle), -rate * Math.sin(angle)]];
    };
    const hermite = (start: number, end: number): readonly (readonly number[])[] => spins(start).map(([value, rate], axis) => {
      const [to, toRate] = spins(end)[axis]!;
      const [seconds, slope] = [end - start, (to! - value!) / (end - start)];
      return [value!, rate!, (3 * slope - 2 * rate! - toRate!) / seconds, (rate! + toRate! - 2 * slope) / (seconds * seconds)];
    });
    const turning: IAutoMovieStagedCurve = curveOf("attitude", [0, 1.5, 3], [hermite(0, 1.5), hermite(1.5, 3)]);
    for (const side of [0, 1])
      for (const shift of [0, 0.3]) {
        const related: relateBodies.IRelated = relateBodies({
          end: 3, bodies: [{ rig: GROUND_RIG }, { rig: GROUND_RIG, id: "box" }], relations: [{ id: "bears", a: on(0), b: on(1), lead: 1 }],
        });
        const pieces: readonly IAutoMovieResolvedPieces[] = standBodies(related).map((one) => (one.body === 0 ? { ...one, attitude: turning } : one));
        const mass: IAutoMovieResolvedMass = {
          bodies: Int32Array.of(side), phase: 0, interval: { start: 0, end: 3 }, mass: 80, rate: 0, turning: null, centre: numbersOf([1], [0.4], [0]),
          loads: [{ relation: 0, force: numbersOf([0], [side ? weight : -weight], [0]), point: numbersOf([1], [0], [shift]), moment: null }],
        };
        const motion: IAutoMovieStagedMotion = acceptStaged(write(related, pieces, [], { masses: [mass] }));
        const { force, moment, point } = motion.relations[0]!;
        assert.deepEqual(evaluateStagedCurve(motion.curves[moment], 1).map(Math.abs), [0, 0, 0]);
        if (shift === 0) assert.equal(point, -1);
        else assert.deepEqual(evaluateStagedCurve(motion.curves[point], 2), [1, 0, shift]);
        const play = read(motion);
        // The error is compared at three places of each piece. Between them it may be a tenth greater.
        const most: number = (1.1 * 2 * 80 * 0.005) / 9;
        for (let index: number = 0; index <= 1000; ++index) {
          const second: number = (3 * index) / 1000;
          const [x, y, z] = evaluateStagedCurve(motion.curves[force], second);
          const world = AutoMovieGeometryQuaternion.rotateVector(frameIn(play({ second }), 0).rotation, { x: x!, y: y!, z: z! });
          assert.ok(Math.hypot(world.x, world.y - weight, world.z) <= most);
        }
      }
  });

  test("a load that grows exponentially is met within its tolerance, for 0.4 s and for 2 s", (): void => {
    for (const end of [0.4, 2]) {
      const related: relateBodies.IRelated = relateBodies({ end, bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: TWO_LEGGED_RIG }], relations: [{ id: "stands", a: on(0), b: on(1), meet: "surfaces" }] });
      const [w, least] = [3.3, 80 * 9.81];
      const force = numbersOf([0, 0, 0, 0, 6, -4], [least], [0, 0, 0, 0, 2, 2]);
      const mass: IAutoMovieResolvedMass = {
        bodies: Int32Array.of(1), phase: 0, interval: { start: 0, end }, mass: 80, rate: w, turning: null, centre: numbersOf([0], [1], [0]),
        loads: [{ relation: 0, force, point: numbersOf([0], [0], [0]), moment: numbersOf([0], [0, 1], [0]) }],
      };
      const motion: IAutoMovieStagedMotion = acceptStaged(write(related, standBodies(related), [], { masses: [mass] }));
      const { force: number, moment } = motion.relations[0]!;
      for (let index: number = 0; index <= 1000; ++index) {
        const second: number = (end * index) / 1000;
        const [rising, falling] = [Math.exp(w * second), Math.exp(-w * second)];
        const [x, y, z] = evaluateStagedCurve(motion.curves[number], second);
        assert.ok(Math.hypot(x! - 6 * rising + 4 * falling, y! - least, z! - 2 * rising - 2 * falling) <= (1.1 * 2 * 80 * 0.005) / (end * end));
        assert.ok(Math.abs(evaluateStagedCurve(motion.curves[moment], second)[1]! - second) < 1e-12);
      }
    }
  });

  test("a relation bears nothing where a mass moves without it, and is open where nothing tells", (): void => {
    const related: relateBodies.IRelated = relateBodies({
      end: 2, bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: FOUR_LEGGED_RIG }, { rig: GROUND_RIG, id: "pack" }],
      relations: [
        { id: "stands", a: on(0), b: on(1), lead: 0.5, meet: "surfaces" }, { id: "straps", a: on(1, 1), b: on(2), lead: 1 },
        { id: "leans", a: on(0), b: on(1), from: 1, lead: 0.5, meet: "surfaces" },
      ],
    });
    const near = (found: readonly number[], wanted: readonly number[]): boolean => wanted.every((one, axis) => Math.abs(found[axis]! - one) < 1e-9);
    const record = (phase: number, loads: readonly number[]): IAutoMovieResolvedMass => ({
      bodies: Int32Array.of(1, 2), phase, interval: { start: phase, end: phase + 1 }, mass: 500, rate: 0, turning: null, centre: numbersOf([1], [1], [0]),
      loads: loads.map((relation) => ({ relation, force: numbersOf([0], [4905], [0]), point: numbersOf([1.5], [0], [0.5]), moment: null })),
    });
    const at = (masses: readonly IAutoMovieResolvedMass[]): IAutoMovieStagedMotion => acceptStaged(write(related, standBodies(related), [], { masses }));
    const motion: IAutoMovieStagedMotion = at([record(0, [0]), record(1, [2])]);
    const [stands, straps, leans] = motion.relations;
    for (const [relation, second, force] of [[stands, 0.5, 4905], [stands, 1.5, 0], [leans, 1.5, 4905]] as const) {
      assert.ok(near(evaluateStagedCurve(motion.curves[relation!.force], second), [0, force, 0]));
      assert.ok(near(evaluateStagedCurve(motion.curves[relation!.point], second), [1.5, 0, 0.5]));
    }
    assert.deepEqual([straps?.point, straps?.force, straps?.moment], [-1, -1, -1]);
    assert.deepEqual(at([record(0, [0])]).relations.map((one) => one.force), [-1, -1, -1]);
    const [odd] = tell(write(related, standBodies(related), [], { masses: [record(0, [9])] }));
    assert.deepEqual([odd?.kind, odd?.segments, odd?.value], ["reference", ["masses", 0, "loads", 0, "relation"], 9]);
  });

  test("the points of loose parts are kept, and a part without them stays at rest", (): void => {
    const related: relateBodies.IRelated = relateBodies({ end: 3, bodies: [{ rig: CLOTHED_RIG }, { rig: GROUND_RIG, fixed: true }], relations: [
      { id: "pinned", a: { type: "loose", body: 0, site: 0, transform: still }, b: on(1), from: 1, lead: 0.5, meet: "surfaces" },
    ] });
    const { loose: blocks } = drapeBody(carryMotion(1, [CLOTHED_RIG, FOUR_LEGGED_RIG, TWO_LEGGED_RIG, GROUND_RIG]), 0, ({ x, y, z }, second) => ({
      place: { x: x + 0.25 * second, y, z: z - 0.5 * second }, speed: { x: 0.25, y: 0, z: -0.5 },
    })).bodies[0]!;
    const [bare, dressed] = [write(related, standBodies(related)), (end: number) => acceptStaged(write(related, standBodies(related), [], { end, loose: [{ body: 0, parts: [...blocks].reverse() }] }))];
    assert.deepEqual(tell(bare).map((one) => [one.kind, one.segments, one.value]), [["missing", ["bodies", 0, "loose", 0], 0], ["missing", ["bodies", 0, "loose", 1], 0]]);
    assert.deepEqual(bare.value.bodies[0]!.loose.map((one) => [one.interval, Array.from(one.places)]), (CLOTHED_RIG.loose ?? []).flatMap((matter) =>
      (matter.type === "joints" ? [] : [[{ start: 0, end: 3 }, Array.from(Float32Array.from(matter.rest))]])));
    const whole: IAutoMovieStagedMotion = dressed(3);
    assert.deepEqual(whole.bodies.map((one) => one.loose), [blocks, []]);
    const { point } = whole.events.find((one) => one.kind === "begin")!;
    assert.ok(point && Math.hypot(point.x - 0.75, point.y - 0.25, point.z) < 1e-6);

    const part: IAutoMovieStagedMotion = dressed(1.1);
    assert.deepEqual(part.bodies[0]!.loose.map((one) => [one.interval, one.places.length / (3 * one.points)]), [[{ start: 0, end: 1.1 }, 6], [{ start: 0, end: 1.1 }, 6]]);
    for (const second of [0, 0.3, 0.99]) assert.deepEqual(read(part)({ second, rates: true }).bodies, read(whole)({ second, rates: true }).bodies);
    const [cloth, rope] = blocks;
    for (const [parts, kind, value] of [
      [[{ ...cloth!, interval: { start: 0, end: 2 } }, rope!], "missing", 2], [[cloth!, rope!, { ...rope!, interval: { start: 2, end: 3 } }], "conflict", 2],
    ] as const) assert.deepEqual(tell(write(related, standBodies(related), [], { loose: [{ body: 0, parts }] })).map((one) => [one.kind, one.value]), [[kind, value]]);
    assert.deepEqual(tell(write(related, standBodies(related), [], { loose: [{ body: 0, parts: blocks }, { body: 7, parts: blocks }] })).map((one) => [one.kind, one.value]), [["reference", 7]]);
  });

  test("a relation begins where a frame stayed, unless the motion ends before that moment", (): void => {
    const stayed = (second: number): relateBodies.IRelated => relateBodies({
      end: 3, bodies: [{ rig: GROUND_RIG }, { rig: GROUND_RIG, id: "other" }], instants: { when: second },
      relations: [{
        // The moments of the only relation have the numbers 2 and 3, and the instant follows.
        id: "waits", from: 0.5, lead: 0.5, b: on(1), a: {
          type: "derived", of: [on(0)], bodies: Int32Array.of(0), statements: new Int32Array(0), moment: 4,
          rule: { type: "held", frame: { type: "world" }, at: { type: "instant", id: "when" } },
        },
      }],
    });
    const begin = (second: number, end: number): IAutoMovieStagedEvent | undefined => {
      const related: relateBodies.IRelated = stayed(second);
      const pieces = standBodies(related, [still, still]).map((one) => (one.body === 0 ? { ...one, place: curveOf("place", [0, 3], [[[0, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]]) } : one));
      return acceptStaged(write(related, pieces, [], { end })).events.find((one) => one.kind === "begin");
    };
    assert.equal(begin(0.25, 3)?.point?.x, 0.5);
    assert.equal(begin(2, 3)?.point?.x, 4);
    assert.equal(begin(2, 1)?.point, null);
  });

  test("a stated share follows its keys over every change of the phase", (): void => {
    const shared = (leadSeconds: readonly number[]): relateBodies.IRelated => relateBodies({
      end: 3, bodies: [{ rig: TWO_LEGGED_RIG }, { rig: EXCAVATOR_RIG }, { rig: GROUND_RIG, id: "beam" }], relations: [
        { id: "gives", a: on(0, 2), b: on(2), leadSeconds, lead: { keys: [0, 1].map((value) => ({ at: { type: "instant", id: "key" }, value })) } },
        { id: "stands", a: on(-1), b: on(1), from: 1, lead: 0.5 },
      ],
    });
    const related: relateBodies.IRelated = shared([0.5, 1.5]);
    const motion: IAutoMovieStagedMotion = acceptStaged(write(related, standBodies(related)));
    const lead: IAutoMovieStagedCurve = motion.curves[motion.relations[0]!.lead]!;
    for (let index: number = 0; index <= 300; ++index) {
      const u: number = Math.min(Math.max(index / 100 - 0.5, 0), 1);
      assert.ok(Math.abs(evaluateStagedCurve(lead, index / 100)[0]! - (3 - 2 * u) * u * u) < 1e-12);
    }
    const never: relateBodies.IRelated = shared([NaN, NaN]);
    const unkeyed = write(never, standBodies(never));
    assert.deepEqual(tell(unkeyed).map((one) => [one.kind, one.segments]), [["missing", ["statements", 0, "lead", "keys"]]]);
    assert.deepEqual(evaluateStagedCurve(unkeyed.value.curves[unkeyed.value.relations[0]!.lead], 2), [0]);
  });
});
