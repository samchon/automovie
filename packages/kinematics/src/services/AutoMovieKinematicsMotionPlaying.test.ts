import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerReader,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagedLoose,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagedSamplePresent,
  IAutoMovieStagedState,
  IAutoMovieStaging,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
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
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { relateBodies } from "../internal/test/relateBodies";
import { standBodies } from "../internal/test/standBodies";
import { writeRest } from "../internal/test/writeRest";
import { AutoMovieKinematicsMotionPlaying } from "./AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsMotionWriting } from "./AutoMovieKinematicsMotionWriting";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

/** A wheel of one hinge on an axle, or any other rig of one hinge. */
const WHEEL_RIG: IAutoMovieRig = {
  type: "rig", id: "wheel",
  materials: [{ id: "rubber", friction: 0.8, restitution: 0, compliance: 0, damping: 0 }],
  links: [{ id: "axle", mass: null, solids: [] }, { id: "wheel", mass: null, solids: [] }],
  joints: [{
    id: "roll", parent: "axle", child: "wheel", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    motion: { type: "axes", axes: [{ id: "roll", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] },
  }],
  sites: [],
};

describe("Playing a motion", (): void => {
  test.each([4, 8])("the body selection is read once for each of %i readers and empty batches stay empty", (count) => {
    const motion = carryMotion(3);
    let selections = 0;
    let mappings = 0;
    const empty = new Proxy<never[]>([], {
      get(target, name, receiver) {
        if (name === "map") ++mappings;
        return Reflect.get(target, name, receiver);
      },
    });
    for (let i = 0; i < count; ++i) {
      const reader = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({
        motion, get bodies() { ++selections; return Int32Array.of(0); },
      }));
      const first = reader.batch(empty);
      assert.deepEqual(first, []);
      assert.notEqual(first, reader.batch(empty));
      const request = { second: 0 };
      assert.deepEqual(reader.batch([request]), [reader.read(request)]);
    }
    assert.deepEqual([selections, mappings], [count, 0]);
  });

  const play = (motion: IAutoMovieStagedMotion, bodies?: Int32Array): IAutoMovieCompilerReader<AutoMovieKinematicsMotionPlaying.IRead, IAutoMovieStagedSample> =>
    acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion, ...(bodies ? { bodies } : {}) }));
  const present = (sample: IAutoMovieStagedSample, body: number): IAutoMovieStagedSamplePresent => {
    const one = sample.bodies[body];
    assert.ok(one?.type === "present");
    return one;
  };
  const alone = (rig: IAutoMovieRig, curves: readonly IAutoMovieStagedCurve[]): IAutoMovieStagedMotion => {
    const { bodies: [body], ...rest } = carryMotion(1, [rig, rig, rig, rig]);
    const { start, end } = { start: curves[0]!.times[0]!, end: curves[0]!.times.at(-1)! };
    return {
      ...rest, interval: { start, end }, curves, relations: [], events: [], instants: [], orders: [{ interval: { start, end }, bodies: Int32Array.of(0) }],
      bodies: [{ ...body!, exists: [{ start, end }], placements: [{ type: "free", interval: { start, end }, place: 0, attitude: 1 }], coordinates: body!.coordinates.map((_, index) => (index + 2 < curves.length ? index + 2 : -1)) }],
    };
  };
  const curve = (kind: IAutoMovieStagedCurve["kind"], times: readonly number[], rows: readonly (readonly number[])[]): IAutoMovieStagedCurve => ({
    kind, width: (rows.length / (times.length - 1)) as IAutoMovieStagedCurve["width"], times: Float64Array.from(times), coefficients: Float64Array.from(rows.flat()),
  });
  const upright = (end: number): IAutoMovieStagedCurve => curve("attitude", [0, end], [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]]);

  test.each([16, 32])("reverse seeks use adjacent pieces and skip excluded rigs across %i intervals", (count) => {
    const endTime: number = count * count;
    const times: number[] = Array.from({ length: count + 1 }, (_, i) => (i === count ? endTime : i));
    const rows = times.slice(0, -1).map((i) => [i, 1, 0, 0]);
    const scalar = curve("scalar", times, rows);
    const motion = alone(WHEEL_RIG, [
      curve("place", [0, endTime], [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]),
      upright(endTime), scalar,
    ]);
    let reads: number = 0;
    const clock = new Proxy(scalar.times, {
      get(target, field) {
        if (typeof field === "string" && /^\d+$/.test(field)) ++reads;
        const value = Reflect.get(target, field, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const body = motion.bodies[0]!;
    let other: number = 0;
    let later: number = 0;
    const exists = rows.map((_, i) => ({
      get start() {
        if (i > 0) ++later;
        return i;
      },
      end: i + 1 === count ? endTime : i + 1,
    }));
    const active = {
      ...body, exists,
      placements: rows.map((_, i) => ({ ...body.placements[0]!, interval: { start: i, end: i + 1 === count ? endTime : i + 1 } })),
      start: {
        root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        values: Float64Array.of(-3),
      },
    };
    const both: IAutoMovieStagedMotion = {
      ...motion, curves: [...motion.curves.slice(0, 2), { ...scalar, times: clock }],
      bodies: [active, { ...body, id: "other", get rig() { ++other; return body.rig; } }],
      orders: [{ interval: motion.interval, bodies: Int32Array.of(0, 1) }],
    };
    const reader = play(both, Int32Array.of(0));
    const requests = rows.map((_, i) => ({ second: count - i - 0.5, rates: true }));
    reads = 0;
    const batch = reader.batch(requests);
    // Two ends, the current bracket, its predecessor and the time origin.
    // The first seek also has to locate its starting piece.
    const budget: number = 6 * count + 4 + Math.ceil(Math.log2(count));
    assert.ok(reads <= budget, String(reads));
    reads = 0;
    const shuffled = requests.map((_, i) => (5 * i) % count);
    assert.deepEqual(reader.batch(shuffled.map((i) => requests[i]!)), shuffled.map((i) => batch[i]));
    assert.ok(reads > budget);
    assert.deepEqual(batch, requests.map((request) => reader.read(request)));
    for (const [i, sample] of batch.entries()) {
      const own = present(sample, 0);
      assert.equal(own.values[0], requests[i]!.second);
      assert.equal(own.rates![0], 1);
      assert.equal(sample.bodies[1]!.type, "absent");
    }
    for (const sample of reader.batch([
      { second: 0, stated: true }, { second: 0, stated: true, side: "left" },
    ])) assert.equal(present(sample, 0).values[0], -3);
    assert.equal(later, 0);
    assert.equal(other, 0);
    assert.equal(present(play(both).read({ second: 0.5 }), 1).values[0], 0.5);
    assert.ok(other > 0);
  });

  test("forward, backward and split reads preserve moving roots and signed rates across a short excursion", () => {
    const start = 0.8533042422128285;
    const stop = start + 0.008313;
    const times = [0, 0.5, start, stop, 1, 1.25];
    const speed = 57.66 / (stop - start);
    const rates = [-72, 0, speed, 0, -24];
    const angles = [36, 0, 0, 57.66, 57.66];
    const motion = alone(WHEEL_RIG, [
      curve("place", times, times.slice(0, -1).flatMap((second) =>
        [[2 * second, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]])),
      upright(1.25),
      curve("scalar", times, angles.map((angle, k) => [angle, rates[k]!, 0, 0])),
    ]);
    const requests = [0.25, 0.5, start, (start + stop) / 2, stop, 1, 1.125]
      .flatMap((second) => (["left", "right"] as const).map((side) => ({ second, side, rates: true })));
    const expected = requests.map((request) => play(motion).read(request));
    const reader = play(motion);
    assert.deepEqual(reader.batch(requests), expected);
    assert.deepEqual(reader.batch([...requests].reverse()), [...expected].reverse());
    assert.deepEqual([...reader.batch(requests.slice(0, 5)), ...reader.batch(requests.slice(5))], expected);
    for (const [index, { second, side }] of requests.entries()) {
      const piece = times.findIndex((time) => side === "left" ? time >= second : time > second) - 1;
      const own = present(expected[index]!, 0);
      assert.equal(own.frames[0], 2 * second);
      assert.equal(own.velocities![0], 2);
      assert.equal(own.values[0], angles[piece]! + rates[piece]! * (second - times[piece]!));
      assert.equal(own.rates![0], rates[piece]);
    }
  });

  test("a root stays at its solved arrival through the final hold, edit and reverse reads", () => {
    const end = 1.125;
    const version = (distance: number) => {
      const root = curve("place", [0, 1, end], [
        [1.5, 0, 0, 0], [0, 0, 0, 0], [0, 0, 3 * distance, -2 * distance],
        [1.5, 0, 0, 0], [0, 0, 0, 0], [distance, 0, 0, 0],
      ]);
      const motion = alone(WHEEL_RIG, [root, upright(end)]);
      return { distance, motion, reader: play(motion) };
    };
    const old = version(1.25);
    const edited = version(1.375);
    const requests = [
      { second: end, side: "left", rates: true },
      { second: 1, side: "right", rates: true },
      { second: 1, side: "left", rates: true },
      { second: 0.5, side: "right", rates: true },
      { second: end, side: "left", rates: true },
    ] as const;
    for (const { distance, motion, reader } of [old, edited, old, version(1.25)]) {
      const samples = reader.batch(requests);
      for (const [i, request] of requests.entries()) {
        const body = present(samples[i]!, 0);
        const passing = request.second < 1;
        assert.deepEqual([...body.frames.subarray(0, 3)], [1.5, 0, passing ? distance / 2 : distance]);
        assert.equal(body.velocities![2], passing ? 1.5 * distance : 0);
        assert.deepEqual(reader.read(request), samples[i]);
        const state = acceptStaged(AutoMovieKinematicsMotionPlaying.state({ motion, ...request }));
        assert.deepEqual(state.bodies[0]!.sample, body);
      }
    }
  });

  test("rate-only edits preserve both sides of a pause and leave earlier readers intact", () => {
    const version = (rate: number) => alone(WHEEL_RIG, [
      curve("place", [0, 3], [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]),
      upright(3),
      curve("scalar", [0, 1, 2, 3], [[0, 3, 0, 0], [3, 0, 0, 0], [3, rate, -3 - rate, 0]]),
    ]);
    const original = play(version(-3));
    const edited = play(version(-1));
    const rows = [[2, "right"], [1, "right"], [1, "left"], [2, "left"], [2, "right"]] as const;
    const requests = rows.map(([second, side]) => ({ second, side, rates: true }));
    for (const [reader, rate] of [[edited, -1], [original, -3], [play(version(-3)), -3]] as const) {
      const batch = reader.batch(requests);
      assert.deepEqual(batch, requests.map((request) => play(version(rate)).read(request)));
      assert.deepEqual(batch.map((sample) => present(sample, 0).rates![0]), [rate, 0, 3, 0, rate]);
      assert.ok(batch.every((sample) => present(sample, 0).values[0] === 3));
    }
  });

  test("each value and rate is that of its polynomial, from both sides of each knot and outside", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(3);
    const player = play(motion);
    for (const second of [0, 0.05, 0.3, 0.65, 0.9, 1, 1.55, 2, 2.9])
      for (const side of ["left", "right"] as const)
        motion.bodies.forEach((body, number) => {
          const { values, rates } = present(player.read({ second, side, rates: true }), number);
          body.coordinates.forEach((index, coordinate) => {
            if (index < 0) {
              assert.equal(values[coordinate], body.still[coordinate]);
              assert.equal(rates![coordinate], 0);
              return;
            }
            const own: IAutoMovieStagedCurve = motion.curves[index]!;
            const [first, last] = [own.times[0]!, own.times.at(-1)!];
            const read: number = Math.min(Math.max(second, first), last);
            const left: boolean = side === "left" && second > 0;
            const before = (order: 0 | 1): number => {
              const piece: number = Math.max(0, own.times.findIndex((time) => time >= read) - 1);
              return evaluateStagedCurve({ ...own, times: own.times.slice(piece, piece + 2), coefficients: own.coefficients.slice(4 * piece, 4 * piece + 4) }, read, order)[0]!;
            };
            const outside: boolean = left ? second <= first || second > last : second < first || second >= last;
            const [value, rate] = left ? [before(0), before(1)] : [evaluateStagedCurve(own, read)[0]!, evaluateStagedCurve(own, read, 1)[0]!];
            assert.ok(Math.abs(values[coordinate]! - value) < 1e-12 * 100);
            assert.ok(Math.abs(rates![coordinate]! - (outside ? 0 : rate)) < 1e-12 * 1000);
          });
        });
  });

  test("a jump of a value and of a rate is read exactly on each side", (): void => {
    const player = play(alone(WHEEL_RIG, [
      curve("place", [0, 1, 2], [[0, 1, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, -2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]),
      upright(2), curve("scalar", [0, 1, 2], [[5, 30, 0, 0], [45, -30, 0, 0]]),
    ]));
    const read = (second: number, side: AutoMovieCompilerSide): readonly (number | undefined)[] => {
      const { values, rates, velocities } = present(player.read({ second, side, rates: true }), 0);
      return [values[0], rates![0], velocities![0]];
    };
    assert.deepEqual(read(1, "left"), [35, 30, 1]);
    assert.deepEqual(read(1, "right"), [45, -30, -2]);
    assert.ok(Math.abs(read(1 - 1e-9, "right")[0]! - 35) <= 30.1e-9);
  });

  test("velocities are the slopes of the frames, free and held, on three unlike rigs", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(5);
    const player = play(motion);
    const h: number = 1e-5;
    for (const second of [0.21, 0.77, 1.31, 1.73, 2.18, 2.71]) {
      const [before, at, after] = [second - h, second, second + h].map((one) => player.read({ second: one, rates: true }));
      motion.bodies.forEach((body, number) => {
        const [a, b, c] = [before!, at!, after!].map((sample) => present(sample, number));
        body.rig.links.forEach((_, link) => {
          for (let axis: number = 0; axis < 3; ++axis)
            assert.ok(Math.abs((c!.frames[7 * link + axis]! - a!.frames[7 * link + axis]!) / (2 * h) - b!.velocities![6 * link + axis]!) < 1e-4);
          const [p, q] = [a!, c!].map((sample) => [...sample.frames.subarray(7 * link + 3, 7 * link + 7)]);
          const [x, y, z, w] = p!;
          const [u, v, s, t] = q!;
          const turn: readonly number[] = [u! * w! - t! * x! - v! * z! + s! * y!, v! * w! - t! * y! - s! * x! + u! * z!, s! * w! - t! * z! - u! * y! + v! * x!];
          const sign: number = u! * x! + v! * y! + s! * z! + t! * w! < 0 ? -1 : 1;
          turn.forEach((one, axis) => assert.ok(Math.abs((sign * one * 180) / Math.PI / h - b!.velocities![6 * link + 3 + axis]!) < 1e-2));
        });
      });
    }
  });

  test("a curve that comes again is read like the one that is written out, at every joint and behind its end", (): void => {
    const passes = (count: number, knots: readonly number[], rows: readonly (readonly number[])[], rise: readonly number[], kind: IAutoMovieStagedCurve["kind"]): readonly [again: IAutoMovieStagedCurve, whole: IAutoMovieStagedCurve] => {
      const period: number = knots.at(-1)! - knots[0]!;
      const numbers: readonly number[] = Array.from({ length: count }, (_, pass) => pass);
      const times: readonly number[] = numbers.flatMap((pass) => knots.slice(0, -1).map((knot) => knot + pass * period));
      return [
        { ...curve(kind, knots, rows), repeats: { count, rise: Float64Array.from(rise) } },
        curve(kind, [...times, knots[0]! + count * period], numbers.flatMap((pass) => rows.map(([value, ...rest], row) => [value! + pass * rise[row % rise.length]!, ...rest]))),
      ];
    };
    // Thirty turns of 360 degrees in uneven steps over 22.5 s, and a wheel hub that goes on by 2.5 m with each.
    const turn = passes(30, [0, 0.25, 0.75], [[0, 400, 0, 0], [100, 520, 0, 0]], [360], "scalar");
    const place = passes(30, [0, 0.75], [[0, 0, 0, 0], [0.4, 0, 0, 0], [1, 2, 4, -1]], [0, 0, 2.5], "place");
    const early = passes(4, [1, 1.5, 2], [[5, 30, 0, 0], [-5, 0, 80, 0]], [-20], "scalar");
    for (const coordinate of [turn, early]) {
      const whole: IAutoMovieStagedMotion = alone(WHEEL_RIG, [place[1], upright(22.5), coordinate[1]]);
      const [written, again] = [play(whole), play({ ...whole, curves: [place[0], whole.curves[1]!, coordinate[0]] })];
      for (const second of [0, 0.1, 0.25, 0.7, 0.75, 1, 1.5, 2, 4.9, 5, 7.3, 21.75, 22, 22.4, 22.5])
        for (const side of ["left", "right"] as const) {
          const [wanted, found] = [written, again].map((one) => present(one.read({ second, side, rates: true }), 0));
          for (const name of ["values", "rates", "frames", "velocities"] as const)
            found![name]!.forEach((value, index) => assert.ok(Math.abs(value - wanted![name]![index]!) < 1e-9 * (1 + Math.abs(value))));
        }
    }
  });

  test("points of loose parts follow their cubics, in the world and in a link, and loose joints have none", (): void => {
    const rig: IAutoMovieRig = { ...CLOTHED_RIG, loose: [{ type: "joints", id: "swing", joints: ["sway"] }, ...CLOTHED_RIG.loose!] };
    const move = ({ x, y, z }: IAutoMovieVector3, second: number) => ({
      place: { x: x + 0.3 * second * second, y: y + 0.5 * second * (1 + x), z: z - 0.1 * second * second * second },
      speed: { x: 0.6 * second, y: 0.5 * (1 + x), z: -0.3 * second * second },
    });
    for (const link of [-1, 0, 1]) {
      const player = play(drapeBody(carryMotion(7, [EXCAVATOR_RIG, rig, WHEEL_RIG, WHEEL_RIG]), 1, move, link));
      for (const second of [0, 0.1, 0.5, 1.37, 2.25, 2.99, 3])
        for (const side of ["left", "right"] as const) {
          const { frames, velocities, loose, looseSpeeds, cells } = present(player.read({ second, side, rates: true }), 1);
          assert.deepEqual([loose.map((one) => one.length), looseSpeeds!.map((one) => one.length), cells], [[0, 15, 12], [0, 15, 12], [null, null, null]]);
          assert.equal(present(player.read({ second, side }), 1).looseSpeeds, null);
          const [px, py, pz, a, b, c, w] = link < 0 ? [0, 0, 0, 0, 0, 0, 1] : frames.subarray(7 * link, 7 * link + 7);
          const [turn, origin] = [{ x: a!, y: b!, z: c!, w: w! }, { x: px!, y: py!, z: pz! }];
          const [vx, vy, vz, wx, wy, wz] = link < 0 ? [0, 0, 0, 0, 0, 0] : velocities!.subarray(6 * link, 6 * link + 6);
          const spin: IAutoMovieVector3 = AutoMovieGeometryVector3.scale({ x: wx!, y: wy!, z: wz! }, Math.PI / 180);
          for (const part of [1, 2]) {
            const matter = rig.loose![part]!;
            assert.ok(matter.type !== "joints");
            for (let first: number = 0; first < matter.rest.length; first += 3) {
              const { place, speed } = move({ x: matter.rest[first]!, y: matter.rest[first + 1]!, z: matter.rest[first + 2]! }, second);
              const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(turn, place);
              const wanted: IAutoMovieVector3 = AutoMovieGeometryVector3.add(origin, arm);
              [wanted.x, wanted.y, wanted.z].forEach((one, axis) => assert.ok(Math.abs(loose[part]![first + axis]! - one) < 2e-6));
              const moves: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
                AutoMovieGeometryVector3.add({ x: vx!, y: vy!, z: vz! }, AutoMovieGeometryVector3.cross(spin, arm)), AutoMovieGeometryQuaternion.rotateVector(turn, speed),
              );
              // A stored place of up to 4 m is rounded by 1.2e-7 m, and the slope of a cubic over 0.25 s has 12 times that.
              [moves.x, moves.y, moves.z].forEach((one, axis) => assert.ok(Math.abs(looseSpeeds![part]![first + axis]! - one) < 1e-5));
            }
          }
        }
    }
  });

  test("a jump into the middle of a cloth that was cut knows its points and its cells", (): void => {
    const base: IAutoMovieStagedMotion = drapeBody(carryMotion(2, [CLOTHED_RIG, WHEEL_RIG, WHEEL_RIG, WHEEL_RIG]), 0, (place) => ({ place, speed: { x: 0, y: 0, z: 0 } }));
    const [cloth, rope] = base.bodies[0]!.loose as readonly [IAutoMovieStagedLoose, IAutoMovieStagedLoose];
    const own = (points: number, start: number, end: number, value: number): IAutoMovieStagedLoose => ({
      ...cloth, interval: { start, end }, step: end - start, points, places: new Float32Array(3 * points).fill(value), speeds: new Float32Array(3 * points),
    });
    const [halves, whole] = [Uint32Array.of(0, 1, 4, 5, 2, 3), Uint32Array.from({ length: 6 }, (_, point) => point)];
    const cut: IAutoMovieStagedLoose = { ...own(6, 1, 2, 7), memory: { format: "automovie.loose.v1", data: Float64Array.of(4, 2) }, rest: Float64Array.of(3), cells: halves, from: { points: Uint32Array.from({ length: 18 }, (_, at) => Math.min(4, Math.floor(at / 3))), weights: Float64Array.from({ length: 18 }, (_, at) => (at % 3 ? 0 : 1)) } };
    const staged = { ...base, bodies: base.bodies.map((body, number) => (number ? body : { ...body, loose: [own(5, 0, 1, 3), cut, own(6, 2, 2.5, 8), { ...own(6, 2.5, 3, 9), cells: whole }, rope] })) };
    const player = play(staged);
    const read = (second: number, side: AutoMovieCompilerSide = "right"): readonly unknown[] => {
      const { loose, cells } = present(player.read({ second, side }), 0);
      return [loose[0]!.length, loose[0]![0], cells[0], cells[1]];
    };
    assert.deepEqual(read(2.2), [18, 8, halves, null]);
    assert.deepEqual([read(1, "left"), read(1), read(2, "left"), read(2)], [[15, 3, null, null], [18, 7, halves, null], [18, 7, halves, null], [18, 8, halves, null]]);
    assert.deepEqual([read(2.5, "left"), read(2.5), read(0.5)], [[18, 8, halves, null], [18, 9, whole, null], [15, 3, null, null]]);
    // What a simulation needs to go on is known only where one ended.
    const request = { second: 2, side: "left" as const };
    const secondPlayer = play(staged);
    const prior = present(secondPlayer.read(request), 0);
    const escaped = present(player.read(request), 0);
    escaped.memory![0]!.data[0] = 7;
    escaped.rest![0]![0] = 8;
    escaped.cells[0]![0] = 5;
    for (const sample of [prior, present(player.read(request), 0), present(secondPlayer.batch([request])[0]!, 0)]) {
      assert.deepEqual(sample.memory?.[0], { format: "automovie.loose.v1", data: Float64Array.of(4, 2) });
      assert.deepEqual(sample.rest?.[0], Float64Array.of(3));
      assert.deepEqual(sample.cells[0], Uint32Array.of(0, 1, 4, 5, 2, 3));
    }
    assert.deepEqual(read(2.2), [18, 8, Uint32Array.of(0, 1, 4, 5, 2, 3), null]);
    const memoryAt = (second: number, side: AutoMovieCompilerSide) => present(player.read({ second, side }), 0).memory;
    assert.deepEqual([memoryAt(1.5, "right"), memoryAt(2, "left"), memoryAt(2, "right")], [undefined, [{ format: "automovie.loose.v1", data: Float64Array.of(4, 2) }, null], undefined]);
    const restAt = (second: number, side: AutoMovieCompilerSide) => present(player.read({ second, side }), 0).rest;
    assert.deepEqual([restAt(1.5, "right"), restAt(2, "left"), restAt(2, "right")], [undefined, [Float64Array.of(3), null], undefined]);
  });

  test("the lowest point of a rolling wheel stands still and its highest one is twice as fast", (): void => {
    const [radius, speed] = [0.4, 3];
    const turn: number = (speed / radius) * (180 / Math.PI);
    const player = play(alone(WHEEL_RIG, [
      curve("place", [0, 2], [[0, 0, 0, 0], [radius, 0, 0, 0], [0, speed, 0, 0]]), upright(2), curve("scalar", [0, 2], [[0, turn, 0, 0]]),
    ]));
    for (const second of [0, 0.3, 1.9]) {
      const velocities = present(player.read({ second, rates: true }), 0).velocities!;
      const forward = (height: number): number => velocities[8]! - (velocities[9]! * Math.PI * -height) / 180;
      assert.ok(Math.abs(forward(-radius)) < 1e-12);
      assert.ok(Math.abs(forward(radius) - 2 * speed) < 1e-12);
    }
  });

  test("a barrow rolls 3 m on its wheel with two crates in its tray, and a horse with two riders goes by the same data", (): void => {
    const [radius, axle] = [0.2, { x: 0, y: -0.25, z: 0.6 }];
    const upward = { x: 0, y: 0, z: 0, w: 1 };
    const barrow: IAutoMovieRig = {
      ...WHEEL_RIG, id: "barrow", links: [{ id: "tray", mass: null, solids: [] }, { id: "wheel", mass: null, solids: [] }],
      joints: [{ ...WHEEL_RIG.joints![0]!, parent: "tray", frame: { position: axle, rotation: upward } }],
      sites: [0.3, -0.3].map((x) => ({
        id: x > 0 ? "left-grip" : "right-grip", on: { type: "link" as const, id: "tray", frame: { position: { x, y: 0.1, z: -0.8 }, rotation: upward } }, surface: { type: "point" as const },
      })),
    };
    const way = (second: number): readonly [place: number, rate: number] => {
      const s: number = second / 2;
      return [3 * s * s * s * (10 - 15 * s + 6 * s * s), 45 * s * s * (1 - s) * (1 - s)];
    };
    const times: Float64Array = Float64Array.from({ length: 9 }, (_, knot) => knot / 4);
    const goes: Float64Array = new Float64Array(96);
    for (let piece: number = 0; piece < 8; ++piece)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(goes, 12 * piece + 8, 0.25, ...way(times[piece]!), ...way(times[piece + 1]!));
    const turns: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times, coefficients: Float64Array.from({ length: 32 }, (_, index) => (goes[12 * Math.floor(index / 4) + 8 + (index % 4)]! * 180) / (Math.PI * radius)),
    };
    for (const [carrier, rider, rolls] of [[barrow, GROUND_RIG, true], [FOUR_LEGGED_RIG, TWO_LEGGED_RIG, false]] as const) {
      const on = (body: number): IAutoMovieResolvedFrame => ({ type: "fixed", body, link: 0, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: upward } });
      const related: relateBodies.IRelated = relateBodies({
        end: 2, bodies: [{ rig: carrier }, { rig: rider, id: "first" }, { rig: rider, id: "second" }],
        relations: [1, 2].map((body) => ({ id: `carries-${body}`, a: on(0), b: on(body), lead: 1 })),
      });
      const stated = standBodies(related, [0, 0.2, -0.3].map((x) => ({ position: { x, y: 0, z: 0 }, rotation: upward })));
      const player = play(acceptStaged(AutoMovieKinematicsMotionWriting.write({
        ...related, loose: [], events: [],
        pieces: stated.map((one) => (one.body > 0 ? one : { ...one, place: { kind: "place", width: 3, times, coefficients: goes }, ...(rolls ? { coordinates: [turns] } : {}) })),
      })));
      for (let index: number = 0; index < 500; ++index) {
        const second: number = index / 250;
        const sample: IAutoMovieStagedSample = player.read({ second, rates: true });
        const { frames, velocities } = present(sample, 0);
        // The cubic through both ends of a piece leaves this way by 0.601 mm at most, in the first and the last piece.
        assert.ok(Math.abs(frames[2]! - way(second)[0]) < 0.61e-3);
        for (const [body, x] of [[1, 0.2], [2, -0.3]] as const) {
          const own: Float64Array = present(sample, body).frames;
          [x, 0, 0].forEach((one, axis) => assert.ok(Math.abs(own[axis]! - frames[axis]! - one) < 1e-12));
        }
        if (!rolls) continue;
        assert.ok(Math.abs(frames[9]! - frames[2]! - axle.z) < 1e-12);
        assert.ok(Math.abs(velocities![8]! - (velocities![9]! * Math.PI * radius) / 180) < 1e-12);
      }
    }
  });

  test("a held body stands in its holder where its curve says, three holders deep", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(9);
    const player = play(motion);
    for (const second of [0.4, 1.2, 1.9, 2.6]) {
      const sample: IAutoMovieStagedSample = player.read({ second });
      motion.bodies.forEach((body, number) => {
        const placement = body.placements.find((one) => one.interval.start <= second && one.interval.end > second)!;
        const root: readonly number[] = [...present(sample, number).frames.subarray(0, 3)];
        const stated: readonly number[] = evaluateStagedCurve(motion.curves[placement.place], second);
        const holder = placement.type === "held" ? [...present(sample, placement.body).frames.subarray(7 * placement.link, 7 * placement.link + 7)] : [0, 0, 0, 0, 0, 0, 1];
        const [x, y, z] = root.map((one, axis) => one - holder[axis]!) as [number, number, number];
        const [a, b, c, w] = holder.slice(3).map((one, axis) => (axis === 3 ? one : -one)) as [number, number, number, number];
        const [p, q, r] = [2 * (b * z - c * y), 2 * (c * x - a * z), 2 * (a * y - b * x)];
        const local: readonly number[] = [x + w * p + b * r - c * q, y + w * q + c * p - a * r, z + w * r + a * q - b * p];
        local.forEach((one, axis) => assert.ok(Math.abs(one - stated[axis]!) < 1e-12 * 20));
      });
    }
  });

  test("a choice of bodies gives the numbers of the whole, and an array belongs to who read it", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(2);
    const [all, some] = [play(motion), play(motion, Int32Array.of(3))];
    for (const second of [2.4, 0.3, 1.5]) {
      const chosen: IAutoMovieStagedSample = some.read({ second, rates: true });
      assert.deepEqual(chosen.bodies[3], all.read({ second, rates: true }).bodies[3]);
      assert.deepEqual(chosen.bodies.map((one) => one.type), ["absent", "absent", "absent", "present"]);
      const again: IAutoMovieStagedSample = some.read({ second, rates: true });
      const own: IAutoMovieStagedSamplePresent = present(chosen, 3);
      for (const array of [own.frames, own.velocities!, own.values, own.rates!]) array.fill(7);
      assert.deepEqual(some.read({ second, rates: true }), again);
    }
    const wrong = AutoMovieKinematicsMotionPlaying.prepare({ motion, bodies: Int32Array.of(4, 3) });
    assert.deepEqual(refuseStaged(wrong).map(({ kind, segments }) => [kind, segments]), [["reference", ["bodies", 0]]]);
    assert.deepEqual(wrong.value?.read({ second: 1.5 }), some.read({ second: 1.5 }));
  });

  test("seconds in any order, twice, in one batch and from two readers give the same bits", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(8);
    const requests = Array.from({ length: 60 }, (_, index) => ({
      second: ((index * 37) % 61) / 20, side: index % 3 ? ("right" as const) : ("left" as const), rates: index % 2 === 0,
    }));
    const [ahead, back] = [play(motion), play(motion)];
    const first = requests.map((request) => ahead.read(request));
    assert.deepEqual([...requests].reverse().map((request) => back.read(request)).reverse(), first);
    assert.deepEqual(ahead.batch(requests), first);
  });

  test("a body and a relation begin from the right and end from the left", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(4);
    const third = motion.bodies[2]!;
    const interval = { start: 1, end: 2 };
    const player = play({
      ...motion, bodies: [...motion.bodies.slice(0, 2), { ...third, exists: [interval], placements: [third.placements[1]!] }],
      orders: [[0, 1], [0, 1, 2], [0, 1]].map((bodies, start) => ({ interval: { start, end: start + 1 }, bodies: Int32Array.from(bodies) })),
    });
    const seen = (second: number, side: AutoMovieCompilerSide): string => player.read({ second, side }).bodies[2]!.type;
    assert.deepEqual([seen(0.5, "right"), seen(1, "left"), seen(1, "right"), seen(2, "left"), seen(2, "right")], ["absent", "absent", "present", "present", "absent"]);
    const holds = (second: number, side: AutoMovieCompilerSide): number => player.read({ second, side }).relations.length;
    assert.deepEqual([holds(0.5, "left"), holds(0.5, "right"), holds(2.5, "left"), holds(2.5, "right")], [0, 1, 1, 0]);
  });

  test("a motion without length gives its one pose at every second and side", (): void => {
    const motion: IAutoMovieStagedMotion = alone(EXCAVATOR_RIG, [curve("place", [2, 3], [[1, 0, 0, 0], [2, 0, 0, 0], [3, 0, 0, 0]]), { ...upright(1), times: Float64Array.of(2, 3) }]);
    const interval = { start: 2, end: 2 };
    const player = play({
      ...motion, interval, orders: [{ interval, bodies: Int32Array.of(0) }],
      bodies: motion.bodies.map((body) => ({ ...body, exists: [interval], placements: body.placements.map((one) => ({ ...one, interval })) })),
    });
    const first = player.read({ second: 2 }).bodies;
    assert.deepEqual([...present(player.read({ second: 2 }), 0).frames.subarray(0, 3)], [1, 2, 3]);
    for (const second of [-1, 2, 3]) for (const side of ["left", "right"] as const) assert.deepEqual(player.read({ second, side }).bodies, first);
  });

  test("lengths scale the places alone", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(6, [WHEEL_RIG, WHEEL_RIG, WHEEL_RIG, WHEEL_RIG]);
    const player = play(motion);
    for (const scale of [0.01, 100]) {
      const scaled = play({ ...motion, curves: motion.curves.map((one) => (one.kind === "place" ? { ...one, coefficients: one.coefficients.map((number) => scale * number) } : one)) });
      for (const second of [0.7, 1.4]) {
        const [small, large] = [player, scaled].map((one) => present(one.read({ second }), 3).frames);
        small!.forEach((one, index) => assert.ok(Math.abs((index % 7 < 3 ? scale : 1) * one - large![index]!) < 1e-13 * Math.max(1, scale)));
      }
    }
  });

  const reader = (declared: IAutoMovieStaging): IAutoMovieCompilerReader<AutoMovieKinematicsMotionPlaying.IRead, IAutoMovieStagedSample> =>
    acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: acceptStaged(writeRest(declared, 4)) }));

  test("a state depends on its second and not on what was read before", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const requests = [3.1, 0.2, 2.5, 0.2].map((second) => ({ second, rates: true }));
      const [ahead, back] = [reader(declared), reader(declared)];
      const first = requests.map((request) => ahead.read(request));
      const second = [...requests].reverse().map((request) => back.read(request)).reverse();
      assert.deepEqual(first, second);
      assert.deepEqual(ahead.batch(requests), first);
    }
  });

  test("the links stand where one pass over the tree puts them", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(HORSE_TROTS_STAGING));
    const rig = staging.bodies[1]?.rig;
    const root = HORSE_TROTS_STAGING.bodies[1]?.start?.place;
    assert.ok(rig && root);
    const { frames } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
      rig, want: {}, pose: { body: 1, root, values: Float64Array.from(rig.coordinates, (one) => one.rest), velocity: null, rates: null },
    }));
    const body = reader(HORSE_TROTS_STAGING).read({ second: 1 }).bodies[1];
    assert.ok(body?.type === "present");
    body.frames.forEach((value, index) => assert.ok(Math.abs(value - (frames[index] ?? 0)) < 1e-9));
  });

  test("a second outside the motion gives its nearest end", (): void => {
    const player = reader(EXCAVATOR_DIGS_STAGING);
    const frames = (second: number, side: "left" | "right" = "right"): readonly number[] => {
      const body = player.read({ second, side }).bodies[1];
      return body?.type === "present" ? [...body.frames] : [];
    };
    assert.deepEqual(frames(-1), frames(0));
    assert.deepEqual(frames(9), frames(4, "left"));
  });

  test("a state hands on what the player gives, with the stored place in each holder and the lead of each relation", (): void => {
    const drawn: IAutoMovieStagedMotion = drapeBody(
      carryMotion(11, [EXCAVATOR_RIG, CLOTHED_RIG, TWO_LEGGED_RIG, WHEEL_RIG]), 1, (place) => ({ place, speed: { x: 1, y: 0, z: 0 } }), 0,
    );
    const { a, b, ...rest } = drawn.relations[0]!;
    const lead: number = drawn.curves.length;
    const hold = (id: string, start: number, end: number) => ({ ...rest, a, b, statement: { path: [id], passes: [] }, interval: { start, end } });
    const motion: IAutoMovieStagedMotion = {
      ...drawn,
      curves: [...drawn.curves, curve("scalar", [0, 3], [[0.2, 0.1, 0, 0]])],
      relations: [hold("early", 0, 0.5), hold("on-0", 0, 3), { ...hold("on-1", 1, 2), lead }, hold("on-2", 0, 3)],
      bodies: drawn.bodies.map((body, number) => ({
        ...body, placements: body.placements.map((one) => (one.type === "held" ? { ...one, relation: number } : one)),
      })),
    };
    const player = play(motion);
    const state = (second: number, side: AutoMovieCompilerSide, from: IAutoMovieStagedMotion = motion): IAutoMovieStagedState =>
      acceptStaged(AutoMovieKinematicsMotionPlaying.state({ motion: from, second, side }));
    for (const [second, side, holders] of [
      [0.3, "right", [null, 1, null, 2]], [1, "left", [null, 0, null, 1]], [1, "right", [null, 0, 1, 2]], [1.7, "right", [null, 0, 1, 2]], [2, "left", [null, 0, 1, 2]], [3, "left", [null, 0, null, 1]],
    ] as const) {
      const { bodies, relations } = state(second, side);
      assert.deepEqual(bodies.map(({ sample }) => sample), player.read({ second, side, rates: true }).bodies);
      assert.deepEqual(bodies.map(({ held }) => held && held.relation), holders);
      bodies.forEach(({ held, sample }, number) => {
        if (!held) return;
        assert.deepEqual([held.body, held.link], [number - 1, motion.bodies[number - 1]!.rig.links.length - 1]);
        const placement = motion.bodies[number]!.placements.find((one) => one.interval.start <= second && one.interval.end >= second && one.type === "held")!;
        assert.deepEqual([...held.place], [...evaluateStagedCurve(motion.curves[placement.place], second)]);
        const holder = bodies[held.body]!.sample;
        assert.ok(sample.type === "present" && holder.type === "present");
        const [x, y, z, p, q, r, w] = Array.from(holder.frames.subarray(7 * held.link, 7 * held.link + 7)) as [number, number, number, number, number, number, number];
        const turn = { x: p, y: q, z: r, w };
        const [px, py, pz] = Array.from(held.place) as [number, number, number];
        const root: IAutoMovieVector3 = AutoMovieGeometryVector3.add({ x, y, z }, AutoMovieGeometryQuaternion.rotateVector(turn, { x: px, y: py, z: pz }));
        [root.x, root.y, root.z].forEach((one, axis) => assert.ok(Math.abs(one - sample.frames[axis]!) < 1e-11));
        const [ax, ay, az, aw] = Array.from(held.attitude) as [number, number, number, number];
        const attitude = AutoMovieGeometryQuaternion.multiply(turn, { x: ax, y: ay, z: az, w: aw });
        [attitude.x, attitude.y, attitude.z, attitude.w].forEach((one, axis) => assert.ok(Math.abs(one - sample.frames[3 + axis]!) < 1e-12));
      });
      for (const [index, relation] of relations.entries())
        assert.ok(Math.abs(relation.lead - (index === holders[2] ? 0.2 + 0.1 * second : 1)) < 1e-15);
    }
    // What happens later and how the motion is called is no part of the state.
    const other: IAutoMovieStagedMotion = {
      ...motion, staging: "other", events: [],
      curves: motion.curves.map((one) => (one.times.length > 2 ? { ...one, coefficients: one.coefficients.map((number, index) => (index >= one.coefficients.length - 4 * one.width && index % 4 === 3 ? number + 0.01 : number)) } : one)),
    };
    assert.deepEqual(state(0.3, "right", other), state(0.3, "right"));
    assert.notDeepEqual(state(2.9, "right", other), state(2.9, "right"));
    for (const [second, side, near] of [[9, "right", 3], [-1, "left", 0]] as const) {
      const outside = AutoMovieKinematicsMotionPlaying.state({ motion, second, side });
      assert.deepEqual(refuseStaged(outside).map(({ kind }) => kind), ["range"]);
      assert.deepEqual(outside.value, state(near, side));
    }
    const loosed = AutoMovieKinematicsMotionPlaying.state({ motion: { ...motion, relations: motion.relations.map((one, index) => (index === 3 ? { ...one, interval: { start: 0, end: 1 } } : one)) }, second: 2.5, side: "right" });
    assert.deepEqual(refuseStaged(loosed).map(({ kind, segments }) => [kind, segments[2]]), [["damaged", 3]]);
    assert.deepEqual([loosed.value?.bodies[3]?.held, loosed.value?.bodies[3]?.sample.type], [null, "present"]);
  });

  test("state prepares only the queried phase without reading unrelated phase curves and preserves edit/restore parity", (): void => {
    const phases: number = 16;
    const targetPhase: number = 7;
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: WHEEL_RIG }));
    let unrelatedCurveReads: number = 0;
    const curves: IAutoMovieStagedCurve[] = [];
    const placements: IAutoMovieStagedMotion["bodies"][number]["placements"][number][] = [];
    const orders: IAutoMovieStagedMotion["orders"][number][] = [];
    const wrapUnused = (c: IAutoMovieStagedCurve, phase: number): IAutoMovieStagedCurve => (
      phase === targetPhase
        ? c
        : {
            ...c,
            coefficients: new Proxy(c.coefficients, {
              get(target, prop) {
                if (typeof prop === "string" && /^\d+$/.test(prop)) ++unrelatedCurveReads;
                const v = Reflect.get(target, prop, target);
                return typeof v === "function" ? v.bind(target) : v;
              },
            }),
          }
    );
    for (let p: number = 0; p < phases; ++p) {
      const placeIdx = curves.push(wrapUnused(curve("place", [p, p + 1], [[p, 1, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), p)) - 1;
      const attIdx = curves.push(wrapUnused(curve("attitude", [p, p + 1], [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]]), p)) - 1;
      placements.push({ type: "free", interval: { start: p, end: p + 1 }, place: placeIdx, attitude: attIdx });
      orders.push({ interval: { start: p, end: p + 1 }, bodies: Int32Array.of(0) });
    }
    const baseMotion: IAutoMovieStagedMotion = {
      type: "staged-motion",
      staging: "multi-phase",
      digest: "d0",
      interval: { start: 0, end: phases },
      curves,
      orders,
      relations: [],
      events: [],
      instants: [],
      bodies: [{
        id: "wheel",
        rig,
        exists: [{ start: 0, end: phases }],
        placements,
        coordinates: new Int32Array(rig.coordinates.length).fill(-1),
        still: Float64Array.from(rig.coordinates, (one) => one.rest),
        loose: [],
      }],
    };
    const initial = acceptStaged(AutoMovieKinematicsMotionPlaying.state({ motion: baseMotion, second: targetPhase + 0.5, side: "right" }));
    assert.equal(unrelatedCurveReads, 0);
    assert.equal(initial.bodies[0]!.sample.type, "present");
    if (initial.bodies[0]!.sample.type === "present")
      assert.ok(Math.abs(initial.bodies[0]!.sample.frames[0]! - (targetPhase + 0.5)) < 1e-12);

    // Edit queried phase curve, verify change, then restore and verify exact parity.
    const editedCurves = curves.slice();
    editedCurves[2 * targetPhase] = curve("place", [targetPhase, targetPhase + 1], [[targetPhase + 5, 1, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    const edited = acceptStaged(AutoMovieKinematicsMotionPlaying.state({ motion: { ...baseMotion, curves: editedCurves }, second: targetPhase + 0.5, side: "right" }));
    assert.notDeepEqual(edited, initial);
    const restored = acceptStaged(AutoMovieKinematicsMotionPlaying.state({ motion: baseMotion, second: targetPhase + 0.5, side: "right" }));
    assert.deepEqual(restored, initial);
    assert.equal(unrelatedCurveReads, 0);
  });
});
