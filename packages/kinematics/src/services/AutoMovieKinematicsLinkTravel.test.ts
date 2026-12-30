import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing, AutoMoviePhysicsClearanceProof } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { BALL_AND_SLIDE_RIG } from "../internal/test/BALL_AND_SLIDE_RIG";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { SIX_LEGGED_RIG } from "../internal/test/SIX_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { carryMotion } from "../internal/test/carryMotion";
import { raiseBoom } from "../internal/test/raiseBoom";
import { refuseStaged } from "../internal/test/refuseStaged";
import { relateBodies } from "../internal/test/relateBodies";
import { standBodies } from "../internal/test/standBodies";
import { AutoMovieKinematicsLinkTravel } from "./AutoMovieKinematicsLinkTravel";
import { AutoMovieKinematicsMotionPlaying } from "./AutoMovieKinematicsMotionPlaying";

/** Where a link stands in the frame of its carrier. */
interface IRelative {
  readonly place: IAutoMovieVector3;
  readonly turn: IAutoMovieQuaternion;
}

describe("How far links move against each other", (): void => {
  /** The excavator of the fixture, with its one curve replaced. */
  const boomOf = (change: (curve: IAutoMovieStagedCurve) => IAutoMovieStagedCurve = (curve) => curve): AutoMovieKinematicsLinkTravel.IProps => {
    const { staging, pieces, interval } = raiseBoom(30);
    const moved: readonly IAutoMovieResolvedPieces[] = pieces.map((one) => ({ ...one, coordinates: one.coordinates.map((curve) => curve && change(curve)) }));
    return { movement: { type: "pieces", staging, pieces: moved }, interval, bodies: Int32Array.of(1) };
  };
  const travel = (props: AutoMovieKinematicsLinkTravel.IProps): AutoMovieKinematicsLinkTravel.ITravel => acceptStaged(AutoMovieKinematicsLinkTravel.prepare(props));
  const written = (motion: IAutoMovieStagedMotion, interval: IAutoMovieMotionInterval, bodies: readonly number[] = [3]): AutoMovieKinematicsLinkTravel.ITravel =>
    travel({ movement: { type: "motion", motion }, interval, bodies: Int32Array.from(bodies) });
  const vary = (one: AutoMovieKinematicsLinkTravel.ITravel, from: number, to: number): Float64Array => {
    const out: Float64Array = new Float64Array(3 * one.links.length).fill(Number.NaN);
    one.vary(Float64Array.of(from), Float64Array.of(to), out);
    return out;
  };
  const bend = (one: AutoMovieKinematicsLinkTravel.ITravel, from: number, to: number): Float64Array => {
    const out: Float64Array = new Float64Array(4 * one.links.length).fill(Number.NaN);
    one.bend(from, to, out);
    return out;
  };
  const place = (one: AutoMovieKinematicsLinkTravel.ITravel, second: number): Float64Array => {
    const out: Float64Array = new Float64Array(7 * one.links.length);
    one.place(Float64Array.of(second), out);
    return out;
  };
  const relative = (one: AutoMovieKinematicsLinkTravel.ITravel, second: number): readonly IRelative[] => {
    const frames: Float64Array = place(one, second);
    const read = (link: number): readonly [IAutoMovieVector3, IAutoMovieQuaternion] => {
      const [x, y, z, a, b, c, w] = Array.from(frames.subarray(7 * link, 7 * link + 7)) as [number, number, number, number, number, number, number];
      return [{ x, y, z }, { x: a, y: b, z: c, w }];
    };
    return one.links.map(({ parent }, link) => {
      const [at, turn] = read(link);
      if (parent < 0) return { place: at, turn };
      const [origin, own] = read(parent);
      const back: IAutoMovieQuaternion = { x: -own.x, y: -own.y, z: -own.z, w: own.w };
      return {
        place: AutoMovieGeometryQuaternion.rotateVector(back, { x: at.x - origin.x, y: at.y - origin.y, z: at.z - origin.z }),
        turn: AutoMovieGeometryQuaternion.multiply(back, turn),
      };
    });
  };
  const length = ({ x, y, z }: IAutoMovieVector3): number => Math.sqrt(x * x + y * y + z * z);
  const less = (a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
  /** The angle between two attitudes, exact also where it is small. */
  const angle = (a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number => {
    const { x, y, z, w } = AutoMovieGeometryQuaternion.multiply({ x: -a.x, y: -a.y, z: -a.z, w: a.w }, b);
    return 2 * Math.atan2(length({ x, y, z }), Math.abs(w));
  };
  const RIGS = [EXCAVATOR_RIG, BALL_AND_SLIDE_RIG, SIX_LEGGED_RIG, FOUR_LEGGED_RIG];

  test("a way there and back is counted whole, and nothing else moves", (): void => {
    const boom = travel(boomOf());
    const link: number = boom.first[1]! + 2;
    vary(boom, 0, 6).forEach((value, index) => {
      if (index === 3 * link + 1) assert.ok(Math.abs(value - (100 * Math.PI) / 180) < 1e-12);
      else assert.equal(value, 0);
    });
    assert.ok(Math.abs(vary(boom, 1, 5)[3 * link + 1]! - (((2 * 50 * 4) / 9) * Math.PI) / 180) < 1e-12);
  });

  test.each([16, 32])("a carrier chain visits %i body declarations once, including shared tails", (count) => {
    const { staging, pieces, interval } = raiseBoom(30);
    const bodies = Array.from({ length: count }, (_, i) => ({ ...staging.bodies[1]!, id: `arm${i}` }));
    const fixed = (body: number): IAutoMovieResolvedFrame => ({
      type: "fixed", body, link: 0, site: -1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    let reads = 0;
    const input = bodies.map((_, i) => ({
      ...pieces[1]!, get body() { ++reads; return i; }, holder: i ? i : -1,
    }));
    const ask = (parent: (i: number) => number) => AutoMovieKinematicsLinkTravel.prepare({
      interval, bodies: Int32Array.of(count - 1, count - 2, count - 1),
      movement: { type: "pieces", pieces: input, staging: {
        ...staging, bodies,
        statements: bodies.map((_, i) => ({
          ...staging.statements[0]!, frames: [fixed(parent(i)), fixed(i)],
        })),
      } },
    });
    const first = acceptStaged(ask((i) => i === count - 1 ? count - 3 : i - 1));
    assert.ok(first.first.every((at) => at >= 0));
    assert.ok(reads <= count * 4, String(reads));
    const cyclic = refuseStaged(ask((i) => i === 1 ? 3 : i - 1));
    assert.deepEqual(cyclic.map(({ kind, value }) => [kind, value]), [["cycle", [3, 2, 1]]]);
    const self = refuseStaged(ask((i) => i === 1 ? 1 : i - 1));
    assert.deepEqual(self.map(({ kind, value }) => [kind, value]), [["cycle", [1]]]);
  });

  test.each([8, 16])("Validate named bodies once and share ordered travel searches for %i clocks", (count) => {
    const { staging, pieces } = raiseBoom(30);
    const bodies = Array.from({ length: count }, (_, i) => ({ ...staging.bodies[1]!, id: "arm" + i }));
    const interval = { start: 0, end: 4 };
    const rows = bodies.map((_, body) => {
      const times = Float64Array.from({ length: 17 }, (_, i) =>
        i % 4 === 0 ? i / 4 : (i + body / count) / 4);
      const place: IAutoMovieStagedCurve = {
        kind: "place", width: 3, times,
        coefficients: Float64Array.from({ length: 16 * 12 }, (_, k) =>
          k % 12 === 1 ? 1 + Math.floor(k / 12) : 0),
      };
      return { ...pieces[1]!, body, place, interval };
    });
    let checks = 0;
    const declared = new Proxy(bodies, {
      get(target, key) {
        if (key === "length") ++checks;
        return Reflect.get(target, key);
      },
    });
    const movement = { type: "pieces", staging: { ...staging, bodies: declared }, pieces: rows } as const;
    const names = Int32Array.from({ length: count + 1 }, (_, i) => i % count);
    const one = travel({ movement, interval, bodies: names });
    // One range check per requested occurrence and the size of the result map.
    assert.ok(checks <= names.length + 1, String(checks));
    assert.equal(one.links.length, count * bodies[0]!.rig.links.length);
    assert.equal(travel({ movement, interval, bodies: new Int32Array() }).links.length, 0);
    for (let i = 63; i >= 0; --i) {
      const time = (i % 16 + i % count / count) / 4;
      const rates = bend(one, time, time);
      for (const [body, row] of rows.entries()) {
        const expected = row.place.times.filter((second) => second <= time).length;
        assert.equal(rates[4 * one.first[body]!], expected);
      }
    }
    names[1] = -1;
    names[count - 1] = count;
    const errors = refuseStaged(AutoMovieKinematicsLinkTravel.prepare({ movement, interval, bodies: names }));
    assert.deepEqual(errors.map(({ segments, value }) => [segments, value]),
      [[["bodies", 1], -1], [["bodies", count - 1], count]]);
  });

  test("a partial turn uses the norm within the query, including either side of its minimum", () => {
    const { staging, pieces } = raiseBoom(30);
    const interval = { start: 0, end: 1 };
    const attitude: IAutoMovieStagedCurve = {
      kind: "attitude", width: 4, times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(-0.6, 1.2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.8, 0, 0, 0),
    };
    const one = travel({
      movement: { type: "pieces", staging, pieces: [{ ...pieces[1]!, attitude }] },
      interval, bodies: Int32Array.of(1),
    });
    for (const [from, to] of [[0.5, 0.51], [0.49, 0.5], [0.495, 0.505]] as const) {
      const turn = vary(one, from, to)[3 * one.first[1]! + 1]!;
      const exact = 2 * (Math.atan(1.5 * (to - 0.5)) - Math.atan(1.5 * (from - 0.5)));
      assert.ok(turn >= exact && turn < 0.04, JSON.stringify({ turn, exact }));
    }
  });

  test.each([72_057_594_037_927_936, 1e308])("prior motion of %d metres cannot hide a later metre", (distance) => {
    const { staging, pieces } = raiseBoom(30);
    const place: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, 1, 2, 3, 6),
      coefficients: Float64Array.of(
        -distance, distance, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 3, -2, 0, 0, 0, 0,
        0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0,
      ),
    };
    const one = travel({
      movement: { type: "pieces", staging, pieces: [{ ...pieces[1]!, place }] },
      interval: { start: 0, end: 6 }, bodies: Int32Array.of(1),
    });
    const bound = vary(one, 1.5, 3.5)[3 * one.first[1]!]!;
    assert.ok(bound >= 1 && bound <= 1.500001, String(bound));
  });

  test("large movement before the query cannot certify clearance across a hidden crossing", () => {
    const rotation = { x: 0, y: 0, z: 0, w: 1 };
    const rig: IAutoMovieRig = {
      type: "rig", id: "block", sites: [],
      materials: [{ id: "steel", friction: 0.4, restitution: 0, compliance: 0, damping: 0 }],
      links: [{
        id: "body", mass: null,
        solids: [{
          kind: "box", id: "block", material: "steel", halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
          transform: { position: { x: 0, y: 0, z: 0 }, rotation },
        }],
      }],
    };
    const related = relateBodies({ end: 5, bodies: [{ rig, id: "moving" }, { rig, id: "standing" }], relations: [] });
    const place: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, 1, 2, 3, 4, 5),
      coefficients: Float64Array.of(
        -72_057_594_037_927_936, 72_057_594_037_927_936, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 3, -2, 0, 0, 0, 0,
        0, 0, 0, 0, 1, 0, -3, 2, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      ),
    };
    const pieces = standBodies(related, [0, 1].map((y) => ({ position: { x: 0, y, z: 0 }, rotation })))
      .map((one) => one.body === 0 ? { ...one, place } : one);
    const one = travel({
      movement: { type: "pieces", staging: related.staging, pieces },
      interval: { start: 0, end: 5 }, bodies: Int32Array.of(0, 1),
    });
    const [answer] = acceptStaged(AutoMoviePhysicsClearanceProof.prove({
      bodies: acceptStaged(AutoMoviePhysicsClearancePreparing.prepare({ links: one.links })),
      pairs: [{ type: "apart", a: one.first[0]!, b: one.first[1]!, gap: 0.1 }],
      domain: [{ from: 1.5, to: 4.5 }], slack: 0.001, resolution: Float64Array.of(0.001),
      until: "whole", most: 100, vary: one.vary, place: one.place,
    }));
    assert.equal(answer?.type, "below");
    assert.equal(vary(one, 1, 2)[0], 0);
    assert.ok(vary(one, 0, 1)[0]! >= 72_057_594_037_927_936);
  });

  test("no link covers more than its bound, and a joint of one axis covers all of it", (): void => {
    for (const seed of [1, 2, 3, 4]) {
      const one = written(carryMotion(seed, RIGS), { start: 1, end: 2 });
      for (const [from, to] of [[1, 2], [1.13, 1.81], [1.35, 1.42]] as const) {
        const bound: Float64Array = vary(one, from, to);
        const steps: number = 2000;
        const states = Array.from({ length: steps + 1 }, (_, step) => relative(one, from + ((to - from) * step) / steps));
        one.links.forEach(({ line }, link) => {
          let [turned, moved] = [0, 0];
          for (let step: number = 1; step <= steps; ++step) {
            turned += angle(states[step - 1]![link]!.turn, states[step]![link]!.turn);
            moved += length(less(states[step]![link]!.place, states[step - 1]![link]!.place));
          }
          const [slide, turn, offset] = [bound[3 * link]!, bound[3 * link + 1]!, bound[3 * link + 2]!];
          assert.ok(turned <= turn + 1e-9);
          assert.ok(moved <= slide + turn * offset + 1e-9);
          if (line) assert.ok(turn - turned < 1e-4);
        });
      }
    }
  });

  test("no link is faster or bends harder than its bound, over knots too", (): void => {
    const h: number = 0.01;
    const axes: readonly IAutoMovieVector3[] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 0.6, z: 0.8 }, { x: 0.48, y: 0.64, z: -0.6 }];
    for (const seed of [5, 6, 7]) {
      const one = written(carryMotion(seed, RIGS), { start: 1, end: 2 });
      for (const [from, to] of [[1, 2], [1.2, 1.5]] as const) {
        const [ways, rates] = [vary(one, from, to), bend(one, from, to)];
        let judged: number = 0;
        for (let step: number = 1; step < 20; ++step) {
          const second: number = from + ((to - from) * step) / 20;
          // A coordinate begins and ends to move with a rate, and no acceleration bounds such a jump.
          if (one.jumps.some((jump) => Math.abs(jump - second) < h)) continue;
          judged += 1;
          const [before, at, after] = [second - h, second, second + h].map((other) => relative(one, other)) as [readonly IRelative[], readonly IRelative[], readonly IRelative[]];
          one.links.forEach((_, link) => {
            const [speed, haste, turn, twist] = Array.from(rates.subarray(4 * link, 4 * link + 4)) as [number, number, number, number];
            const offset: number = ways[3 * link + 2]!;
            const judge = (read: (state: IRelative) => IAutoMovieVector3, first: number, next: number): void => {
              const [a, b, c] = [before[link]!, at[link]!, after[link]!].map(read) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
              assert.ok(length(less(c, a)) / (2 * h) <= first + 1e-9);
              assert.ok(length(less(less(c, b), less(b, a))) / (h * h) <= next + 1e-7);
            };
            for (const axis of axes) judge((state) => AutoMovieGeometryQuaternion.rotateVector(state.turn, axis), turn, twist + turn * turn);
            judge((state) => state.place, speed + turn * offset, haste + 2 * turn * speed + (twist + turn * turn) * offset);
          });
        }
        assert.ok(judged > 0);
      }
    }
  });

  test("a smooth knot is no jump and a turned rate is one", (): void => {
    const one = travel(boomOf((curve) => ({ ...curve, times: Float64Array.of(0, 2, 3, 6), coefficients: Float64Array.of(0, 10, 0, 0, 20, 10, 0, 0, 30, -10, 0, 0) })));
    assert.deepEqual([...one.knots], [0, 2, 3, 6]);
    assert.deepEqual([...one.jumps], [3]);
    assert.deepEqual([...travel(boomOf()).jumps], []);
  });

  test("a curve that comes again is read as if it were written out", (): void => {
    const pass: readonly number[] = [0, 60, 0, 0, 30, 60, -40, 0];
    const again = travel(boomOf((curve) => ({
      ...curve, times: Float64Array.of(0, 0.5, 1.5), coefficients: Float64Array.from(pass), repeats: { count: 4, rise: Float64Array.of(50) },
    })));
    const whole = travel(boomOf((curve) => ({
      ...curve, times: Float64Array.of(0, 0.5, 1.5, 2, 3, 3.5, 4.5, 5, 6),
      coefficients: Float64Array.from([0, 1, 2, 3].flatMap((number) => pass.map((one, index) => (index % 4 === 0 ? one + 50 * number : one)))),
    })));
    assert.deepEqual(again.knots, whole.knots);
    assert.deepEqual(again.jumps, whole.jumps);
    for (const [from, to] of [[0, 6], [0.2, 5.1], [1.6, 1.9], [1.5, 4.5]] as const) {
      assert.deepEqual(vary(again, from, to), vary(whole, from, to));
      assert.deepEqual(bend(again, from, to), bend(whole, from, to));
    }
  });

  test("the places are those of the player to the last bit, from inside at both ends", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(4, RIGS);
    const one = written(motion, { start: 1, end: 2 });
    const points = acceptStaged(AutoMovieKinematicsLinkTravel.prepare({
      movement: { type: "motion", motion }, interval: { start: 1, end: 2 }, bodies: Int32Array.of(3),
    }, "places"));
    assert.deepEqual(points.first, one.first);
    assert.equal(points.count, one.links.length);
    assert.ok(!("vary" in points) && !("bend" in points) && !("jumps" in points));
    const current: Float64Array = new Float64Array(7 * points.count);
    const player = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
    for (const [second, side] of [[1.7, "right"], [1, "right"], [2, "left"], [1.7, "right"]] as const) {
      const frames: Float64Array = place(one, second);
      points.place(second, side, current);
      assert.deepEqual(current, frames);
      player.read({ second, side }).bodies.forEach((body, number) => {
        assert.ok(body.type === "present");
        const first: number = one.first[number]!;
        assert.deepEqual(frames.slice(7 * first, 7 * first + body.frames.length), body.frames);
      });
    }
  });

  test("each root hangs on the link that holds it, behind it in the list", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(1, RIGS);
    const { links, first } = written(motion, { start: 1.2, end: 1.8 });
    const last = (body: number): number => first[body]! + motion.bodies[body]!.rig.links.length - 1;
    assert.deepEqual([0, 1, 2, 3].map((body) => links[first[body]!]!.parent), [-1, last(0), last(1), last(2)]);
    links.forEach(({ parent }, index) => assert.ok(parent < index));
    const free = written(motion, { start: 0.2, end: 0.9 });
    assert.deepEqual([...free.first.subarray(0, 2)], [-1, -1]);
    assert.equal(free.links[free.first[2]!]!.parent, -1);
    const boom = travel(boomOf());
    assert.deepEqual(boom.links[boom.first[1]! + 2]!.line, EXCAVATOR_RIG.joints![1]!.motion.type === "axes" ? EXCAVATOR_RIG.joints![1]!.motion.axes[0]!.direction : null);
  });

  test("two bodies that ride on one that drives do not move against it", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(2, RIGS);
    const still = (kind: "place" | "attitude", values: readonly number[]): IAutoMovieStagedCurve => ({
      kind, width: kind === "place" ? 3 : 4, times: Float64Array.of(0, 3), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
    });
    const count: number = motion.curves.length;
    const riding: IAutoMovieStagedMotion = {
      ...motion, curves: [...motion.curves, still("place", [1, 2, 3]), still("attitude", [0, 0.6, 0, 0.8])],
      bodies: motion.bodies.map((body, number) => (number === 0 ? body : {
        ...body, coordinates: body.coordinates.map(() => -1),
        placements: [{ type: "held", interval: { start: 0, end: 3 }, relation: 0, body: 0, link: number % 2, place: count, attitude: count + 1 }],
      })),
    };
    const one = written(riding, { start: 0, end: 3 }, [1, 2]);
    const [ways, rates] = [vary(one, 0, 3), bend(one, 0, 3)];
    assert.ok(ways[3 * one.first[0]!]! > 0);
    for (let link: number = one.first[1]!; link < one.links.length; ++link) {
      assert.deepEqual([...ways.subarray(3 * link, 3 * link + 2)], [0, 0]);
      assert.deepEqual([...rates.subarray(4 * link, 4 * link + 4)], [0, 0, 0, 0]);
    }
  });

  test("two wagons 10 mm apart are proven clear with two readings while their train drives 600 m around a curve", (): void => {
    const upright: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const wagon: IAutoMovieRig = {
      type: "rig", id: "wagon", materials: [{ id: "steel", friction: 0.4, restitution: 0, compliance: 0, damping: 0 }], sites: [],
      links: [{
        id: "body", mass: null,
        solids: [{ kind: "box", id: "hull", material: "steel", halfExtents: { x: 1.4, y: 1.5, z: 5 }, transform: { position: { x: 0, y: 1.5, z: 0 }, rotation: upright } }],
      }],
    };
    const on = (body: number): IAutoMovieResolvedFrame => ({ type: "fixed", body, link: 0, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: upright } });
    const related: relateBodies.IRelated = relateBodies({
      end: 60, bodies: [{ rig: { ...wagon, id: "train", links: [{ id: "frame", mass: null, solids: [] }] } }, { rig: wagon, id: "front" }, { rig: wagon, id: "rear" }],
      relations: [1, 2].map((body) => ({ id: `couples-${body}`, a: on(0), b: on(body), lead: 1 })),
    });
    // A quarter of a round with 10 m/s, cut into 60 pieces.
    const [spin, radius] = [Math.PI / 120, 1200 / Math.PI];
    const times: Float64Array = Float64Array.from({ length: 61 }, (_, second) => second);
    const [place, attitude] = [new Float64Array(720), new Float64Array(960)];
    const { writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;
    for (let second: number = 0; second < 60; ++second) {
      const [a, b] = [spin * second, spin * (second + 1)];
      writeCubicPiece(place, 12 * second, 1, radius * (1 - Math.cos(a)), 10 * Math.sin(a), radius * (1 - Math.cos(b)), 10 * Math.sin(b));
      writeCubicPiece(place, 12 * second + 8, 1, radius * Math.sin(a), 10 * Math.cos(a), radius * Math.sin(b), 10 * Math.cos(b));
      writeCubicPiece(attitude, 16 * second + 4, 1, Math.sin(a / 2), (spin / 2) * Math.cos(a / 2), Math.sin(b / 2), (spin / 2) * Math.cos(b / 2));
      writeCubicPiece(attitude, 16 * second + 12, 1, Math.cos(a / 2), (-spin / 2) * Math.sin(a / 2), Math.cos(b / 2), (-spin / 2) * Math.sin(b / 2));
    }
    const pieces: readonly IAutoMovieResolvedPieces[] = standBodies(related, [0, 5.005, -5.005].map((z) => ({ position: { x: 0, y: 0, z }, rotation: upright }))).map((one) =>
      (one.body === 0 ? { ...one, place: { kind: "place", width: 3, times, coefficients: place }, attitude: { kind: "attitude", width: 4, times, coefficients: attitude } } : one));
    const { links, first, ...moves } = travel({ movement: { type: "pieces", staging: related.staging, pieces }, interval: { start: 0, end: 60 }, bodies: Int32Array.of(1, 2) });
    let readings: number = 0;
    const [answer] = acceptStaged(AutoMoviePhysicsClearanceProof.prove({
      bodies: acceptStaged(AutoMoviePhysicsClearancePreparing.prepare({ links })), pairs: [{ type: "apart", a: first[1]!, b: first[2]!, gap: 0.005 }],
      domain: [{ from: 0, to: 60 }], slack: 0.001, resolution: Float64Array.of(0.001), until: "whole", most: 100, vary: moves.vary, bend: moves.bend,
      place: (at, out) => {
        readings += 1;
        moves.place(at, out);
      },
    }));
    assert.equal(answer?.type, "clear");
    assert.ok(answer.least > 0.004 && answer.least < 0.01 + 1e-9);
    assert.equal(readings, 2);
  });

  test("an answer does not depend on what was asked before", (): void => {
    const one = written(carryMotion(3, RIGS), { start: 1, end: 2 });
    const spans = Array.from({ length: 24 }, (_, index) => {
      const from: number = 1 + ((index * 7) % 24) / 24;
      return [from, from + ((index * 5) % 11) * ((2 - from) / 11)] as const;
    });
    const read = ([from, to]: readonly [number, number]): readonly Float64Array[] => [vary(one, from, to), bend(one, from, to), place(one, from)];
    const first = spans.map(read);
    assert.deepEqual([...spans].reverse().map(read).reverse(), first);
    assert.ok(vary(one, 1.3, 1.3).every((value) => value === 0));
    assert.throws(() => vary(one, 1.5, 1.4), RangeError);
    assert.throws(() => bend(one, 1.5, 1.4), RangeError);
  });

  test("a body without one known way is left out with its place, and the others stay", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(1, RIGS);
    const ask = (interval: IAutoMovieMotionInterval, bodies: readonly number[] = [3]): readonly (readonly [string, unknown])[] =>
      refuseStaged(AutoMovieKinematicsLinkTravel.prepare({ movement: { type: "motion", motion }, interval, bodies: Int32Array.from(bodies) })).map(({ kind, value }) => [kind, value]);
    assert.deepEqual(ask({ start: 0.5, end: 1.5 }), [["conflict", 1]]);
    assert.deepEqual(ask({ start: 2.5, end: 3.5 }), [["missing", 3]]);
    assert.deepEqual(ask({ start: 1, end: 2 }, [4]), [["reference", 4]]);
    assert.deepEqual(ask({ start: 2, end: 1 }).map(([kind]) => kind), ["range"]);
    assert.deepEqual(ask({ start: Number.NaN, end: 1 }).map(([kind]) => kind), ["range"]);
    // Body 3 changes its holder at 1 s. What it stands on goes on alone.
    const prepare = (interval: IAutoMovieMotionInterval, ...bodies: readonly number[]) =>
      AutoMovieKinematicsLinkTravel.prepare({ movement: { type: "motion", motion }, interval, bodies: Int32Array.from(bodies) }).value!;
    const [some, alone] = [prepare({ start: 0.5, end: 1.5 }, 3, 0), prepare({ start: 0.5, end: 1.5 }, 0)];
    assert.equal(some.first[3], -1);
    assert.ok(some.first[0]! >= 0);
    assert.deepEqual([some.links, place(some, 0.8), vary(some, 0.6, 0.9)], [alone.links, place(alone, 0.8), vary(alone, 0.6, 0.9)]);
    assert.deepEqual(prepare({ start: 2, end: 1 }, 3).knots, prepare({ start: 1, end: 2 }, 3).knots);
    const { staging, pieces, interval } = raiseBoom(30);
    const solved = (changed: readonly IAutoMovieResolvedPieces[]): readonly string[] =>
      refuseStaged(AutoMovieKinematicsLinkTravel.prepare({ movement: { type: "pieces", staging, pieces: changed }, interval, bodies: Int32Array.of(1) })).map(({ kind }) => kind);
    assert.deepEqual(solved(pieces.filter(({ body }) => body !== 1)), ["missing"]);
    assert.deepEqual(solved(pieces.map((one) => ({ ...one, interval: { start: 0, end: 5 } }))), ["missing"]);
    assert.deepEqual(solved(pieces.map((one) => ({ ...one, place: null }))), ["missing"]);
    assert.deepEqual(solved([...pieces, { ...pieces[1]!, interval: { start: 2, end: 3 } }]), ["conflict"]);
  });

  test("prepared places perform zero body-table reads from the first read and preserve edit/restore parity", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(1, RIGS);
    let bodyReads = 0;
    const watchedMotion: IAutoMovieStagedMotion = {
      ...motion,
      get bodies() {
        ++bodyReads;
        return motion.bodies;
      },
    };
    const places = acceptStaged(AutoMovieKinematicsLinkTravel.prepare(
      { movement: { type: "motion", motion: watchedMotion }, interval: { start: 1, end: 2 }, bodies: Int32Array.of(0, 3) },
      "places",
    ));
    const readsAfterPrepare = bodyReads;
    const outA = new Float64Array(7 * places.count);
    const outB = new Float64Array(7 * places.count);
    places.place(1.25, "right", outA);
    places.place(1.75, "left", outB);
    places.place(1.25, "right", outB);
    assert.equal(bodyReads, readsAfterPrepare);
    assert.deepEqual(outB, outA);

    // Edit and restore parity against a fresh preparation.
    const edited = carryMotion(2, RIGS);
    const editedPlaces = acceptStaged(AutoMovieKinematicsLinkTravel.prepare(
      { movement: { type: "motion", motion: edited }, interval: { start: 1, end: 2 }, bodies: Int32Array.of(0, 3) },
      "places",
    ));
    const outEdited = new Float64Array(7 * editedPlaces.count);
    editedPlaces.place(1.25, "right", outEdited);
    assert.notDeepEqual(outEdited, outA);
    const freshPlaces = acceptStaged(AutoMovieKinematicsLinkTravel.prepare(
      { movement: { type: "motion", motion }, interval: { start: 1, end: 2 }, bodies: Int32Array.of(0, 3) },
      "places",
    ));
    const outFresh = new Float64Array(7 * freshPlaces.count);
    freshPlaces.place(1.25, "right", outFresh);
    assert.deepEqual(outFresh, outA);
  });
});
