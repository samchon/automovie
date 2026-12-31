import type {
  IAutoMovieRig,
  IAutoMovieRigSolid,
  IAutoMovieStagedBound,
  IAutoMovieStagedCurve,
  IAutoMovieStagedLoose,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { BALL_AND_SLIDE_RIG } from "../internal/test/BALL_AND_SLIDE_RIG";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { SIX_LEGGED_RIG } from "../internal/test/SIX_LEGGED_RIG";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { carryMotion } from "../internal/test/carryMotion";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsMotionBounding } from "./AutoMovieKinematicsMotionBounding";
import { AutoMovieKinematicsMotionPlaying } from "./AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 } as const;
const TILTED = { x: 0.48, y: 0, z: 0.36, w: 0.8 } as const;

describe("Bounds between two seconds", (): void => {
  const bound = (motion: IAutoMovieStagedMotion, start: number, end: number, links: boolean = false, bodies: Int32Array | null = null): readonly IAutoMovieStagedBound[] =>
    acceptStaged(AutoMovieKinematicsMotionBounding.bound({ motion, interval: { start, end }, bodies, links }));
  const near = (found: number, expected: number, error: number): void => assert.ok(Math.abs(found - expected) <= error, `${found} is not ${expected} within ${error}`);

  /** A rod or wheel on one hinge about x, with the given solids on the moving link. */
  const hinge = (solids: readonly IAutoMovieRigSolid[]): IAutoMovieRig => ({
    type: "rig", id: "hinge",
    materials: [{ id: "steel", friction: 0.8, restitution: 0, compliance: 0, damping: 0 }],
    links: [{ id: "base", mass: null, solids: [] }, { id: "arm", mass: null, solids }],
    joints: [{
      id: "turn", parent: "base", child: "arm", frame: { position: { x: 0, y: 0, z: 0 }, rotation: UPRIGHT },
      motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] },
    }],
    sites: [],
  });
  const ball = (radius: number, position: IAutoMovieVector3): IAutoMovieRigSolid => ({ kind: "sphere", id: "ball", material: "steel", radius, transform: { position, rotation: UPRIGHT } });
  const curve = (kind: IAutoMovieStagedCurve["kind"], times: readonly number[], rows: readonly (readonly number[])[]): IAutoMovieStagedCurve => ({
    kind, width: (rows.length / (times.length - 1)) as IAutoMovieStagedCurve["width"], times: Float64Array.from(times), coefficients: Float64Array.from(rows.flat()),
  });
  const upright = (end: number): IAutoMovieStagedCurve => curve("attitude", [0, end], [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]]);
  /** One body from 0 s on along a place, an attitude and the curve of its first coordinate. */
  const alone = (rig: IAutoMovieRig, place: IAutoMovieStagedCurve, coordinate: IAutoMovieStagedCurve | null): IAutoMovieStagedMotion => {
    const { bodies: [body], ...rest } = carryMotion(1, [rig, rig, rig, rig]);
    const interval = { start: 0, end: place.times.at(-1)! };
    return {
      ...rest, interval, curves: [place, upright(interval.end), ...(coordinate ? [coordinate] : [])], relations: [], events: [], instants: [],
      orders: [{ interval, bodies: Int32Array.of(0) }],
      bodies: [{
        ...body!, exists: [interval], placements: [{ type: "free", interval, place: 0, attitude: 1 }],
        coordinates: body!.coordinates.map((_, index) => (coordinate && index === 0 ? 2 : -1)), still: new Float64Array(body!.coordinates.length),
      }],
    };
  };
  const standing = (end: number): IAutoMovieStagedCurve => curve("place", [0, end], [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);

  test.each([8, 16])("bound %i sections with one solid preparation and one sweep per continuous knot", (count) => {
    const times = Array.from({ length: count + 1 }, (_, i) => i / count);
    const make = (jump: boolean, radius: number) => alone(
      hinge([ball(radius, { x: 0, y: 1, z: 0 })]), standing(1),
      curve("scalar", times, times.slice(0, -1).map((t) =>
        jump && t >= 0.5 ? [1 - t, -1, 0, 0] : [t, 1, 0, 0])),
    );
    const base = make(false, 0.1);
    const changed = make(true, 0.2);
    const spy = vi.spyOn(AutoMovieKinematicsTreeSweep, "sweep");
    try {
      for (const motion of [base, changed]) {
        spy.mockClear();
        const [whole] = bound(motion, 0, 1);
        assert.equal(spy.mock.calls.length, count + (motion === base ? 1 : 2));
        assert.equal(whole!.leap > 0, motion === changed);
      }
    } finally {
      spy.mockRestore();
    }

    for (const motion of [base, changed, base]) {
      let reads = 0;
      const body = motion.bodies[0]!;
      const { rig } = body;
      const counted = {
        ...motion, bodies: [{
          ...body, rig: {
            ...rig, rig: { ...rig.rig, links: rig.rig.links.map((link) => ({
              ...link, get solids() { ++reads; return link.solids; },
            })) },
          },
        }],
      };
      const ask = AutoMovieKinematicsMotionBounding.prepare(counted);
      const empty = { interval: motion.interval, bodies: new Int32Array(), links: true };
      assert.deepEqual(ask(empty), AutoMovieKinematicsMotionBounding.bound({ motion, ...empty }));
      assert.equal(reads, 0);
      for (let i = count - 1; i >= 0; --i) {
        const interval = { start: times[i]!, end: times[i + 1]! };
        const props = { interval, bodies: null, links: i % 2 === 0 };
        assert.deepEqual(ask(props), AutoMovieKinematicsMotionBounding.bound({ motion, ...props }));
      }
      const clipped = { interval: { start: -1, end: 0.5 }, bodies: null, links: true };
      assert.deepEqual(ask(clipped), AutoMovieKinematicsMotionBounding.bound({ motion, ...clipped }));
      assert.equal(reads, rig.rig.links.length);
    }
  });

  /** Points on the surface of a solid, in the axes of its link. */
  const pointsOf = (solid: IAutoMovieRigSolid): readonly IAutoMovieVector3[] => {
    if (solid.kind === "terrain") return [];
    const { position, rotation } = solid.transform;
    const place = (p: IAutoMovieVector3): IAutoMovieVector3 => {
      const [a, b, c] = turned(rotation, p);
      return { x: position.x + a, y: position.y + b, z: position.z + c };
    };
    const round: readonly IAutoMovieVector3[] = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].flatMap((z) => {
      const size: number = Math.sqrt(x * x + y * y + z * z);
      return size === 0 ? [] : [{ x: x / size, y: y / size, z: z / size }];
    })));
    switch (solid.kind) {
      case "sphere":
        return round.map(({ x, y, z }) => place({ x: solid.radius * x, y: solid.radius * y, z: solid.radius * z }));
      case "capsule":
        return [1, -1].flatMap((side) => round.map(({ x, y, z }) => place({ x: solid.radius * x, y: side * solid.halfLength + solid.radius * y, z: solid.radius * z })));
      case "box": {
        const { x, y, z } = solid.halfExtents;
        return [x, -x].flatMap((a) => [y, -y].flatMap((b) => [z, -z].map((c) => place({ x: a, y: b, z: c }))));
      }
      case "cylinder":
        return Array.from({ length: 16 }, (_, index) => (index * Math.PI) / 8).flatMap((angle) =>
          [1, -1].map((side) => place({ x: solid.radius * Math.sin(angle), y: side * solid.halfLength, z: solid.radius * Math.cos(angle) })));
      case "hull":
        return solid.points.map(place);
      case "mesh":
        return Array.from({ length: solid.positions.length / 3 }, (_, at) => place({ x: solid.positions[3 * at]!, y: solid.positions[3 * at + 1]!, z: solid.positions[3 * at + 2]! }));
    }
  };
  function turned({ x, y, z, w }: { readonly x: number; readonly y: number; readonly z: number; readonly w: number }, p: IAutoMovieVector3): readonly [number, number, number] {
    const [a, b, c] = [2 * (y * p.z - z * p.y), 2 * (z * p.x - x * p.z), 2 * (x * p.y - y * p.x)];
    return [p.x + w * a + y * c - z * b, p.y + w * b + z * a - x * c, p.z + w * c + x * b - y * a];
  }
  /** Test every point of every solid of a body at one second against a bound of its link. */
  const judge = (motion: IAutoMovieStagedMotion, body: IAutoMovieStagedSampleBody, number: number, boundOf: (link: number) => IAutoMovieStagedBound): void => {
    if (body.type === "absent") return;
    const { rig } = motion.bodies[number]!;
    rig.links.forEach(({ id }, link) => {
      const { least, most, speed, turn } = boundOf(link);
      const [x, y, z, a, b, c, w] = Array.from(body.frames.subarray(7 * link, 7 * link + 7)) as [number, number, number, number, number, number, number];
      const [vx, vy, vz, wx, wy, wz] = Array.from(body.velocities!.subarray(6 * link, 6 * link + 6)) as [number, number, number, number, number, number];
      const scale: number = 1 + Math.abs(x) + Math.abs(y) + Math.abs(z);
      assert.ok(Math.hypot(wx, wy, wz) <= turn * (1 + 1e-12) + 1e-9);
      for (const point of [{ x: 0, y: 0, z: 0 }, ...rig.rig.links.find((one) => one.id === id)!.solids.flatMap(pointsOf)]) {
        const arm = turned({ x: a, y: b, z: c, w }, point);
        const at = [x + arm[0], y + arm[1], z + arm[2]] as const;
        [least.x, least.y, least.z].forEach((low, axis) => assert.ok(at[axis]! >= low - 1e-12 * scale));
        [most.x, most.y, most.z].forEach((high, axis) => assert.ok(at[axis]! <= high + 1e-12 * scale));
        const [rx, ry, rz] = [wx, wy, wz].map((one) => (one * Math.PI) / 180) as [number, number, number];
        assert.ok(Math.hypot(vx + ry * arm[2] - rz * arm[1], vy + rz * arm[0] - rx * arm[2], vz + rx * arm[1] - ry * arm[0]) <= speed * (1 + 1e-12) + 1e-9);
      }
    });
  };
  /** A lamp with a solid of every kind on its links. */
  const every: IAutoMovieRig = {
    ...BALL_AND_SLIDE_RIG, materials: [{ id: "steel", friction: 0.8, restitution: 0, compliance: 0, damping: 0 }],
    links: BALL_AND_SLIDE_RIG.links.map((link, index) => ({
      ...link,
      solids: ([
        [{ kind: "cylinder", id: "rod", material: "steel", radius: 0.07, halfLength: 0.6, transform: { position: { x: 0.2, y: 0.1, z: 0 }, rotation: TILTED } }],
        [
          { kind: "capsule", id: "grip", material: "steel", radius: 0.05, halfLength: 0.3, transform: { position: { x: 0, y: 0.2, z: 0.1 }, rotation: TILTED } },
          ball(0.12, { x: 0, y: -0.4, z: 0.3 }),
        ],
        [
          { kind: "hull", id: "horn", material: "steel", transform: { position: { x: 0.1, y: 0, z: 0 }, rotation: TILTED }, points: [{ x: 0, y: 0, z: 0 }, { x: 0.3, y: 0, z: 0 }, { x: 0, y: 0.5, z: 0 }, { x: 0, y: 0, z: 0.2 }] },
          {
            kind: "mesh", id: "leaf", material: "steel", closed: false, indices: Uint32Array.of(0, 1, 2), positions: Float64Array.of(0, 0, 0, 0.4, 0.1, 0, 0.1, 0.5, 0.2),
            transform: { position: { x: 0, y: 0.3, z: 0 }, rotation: TILTED },
          },
        ],
      ] satisfies IAutoMovieRigSolid[][])[index]!,
    })),
  };

  test("no solid leaves its bound and none is faster, held and free, on seven unlike rigs", (): void => {
    for (const [seed, rigs] of [
      [1, [EXCAVATOR_RIG, every, SIX_LEGGED_RIG, FOUR_LEGGED_RIG]], [2, [every, TWO_LEGGED_RIG, EXCAVATOR_RIG, GROUND_RIG]], [3, [SIX_LEGGED_RIG, SIX_LEGGED_RIG, every, every]],
    ] as const) {
      const motion: IAutoMovieStagedMotion = carryMotion(seed, rigs);
      const player = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
      for (const [start, end] of [[0, 3], [0.8, 1.3], [1.41, 1.44], [2.05, 2.2]] as const) {
        const bounds = bound(motion, start, end, true);
        const byLink = new Map(bounds.map((one) => [`${one.body}/${one.link}`, one]));
        for (let step: number = 0; step <= 40; ++step) {
          const second: number = start + ((end - start) * step) / 40;
          for (const side of ["left", "right"] as const) {
            if ((step === 0 && side === "left") || (step === 40 && side === "right")) continue;
            player.read({ second, side, rates: true }).bodies.forEach((body, number) => {
              judge(motion, body, number, (link) => byLink.get(`${number}/${link}`)!);
              judge(motion, body, number, () => byLink.get(`${number}/-1`)!);
            });
          }
        }
      }
    }
  });

  test("no velocity changes by more than the acceleration and the jumps give it", (): void => {
    for (const [seed, rigs] of [[1, [EXCAVATOR_RIG, every, SIX_LEGGED_RIG, FOUR_LEGGED_RIG]], [2, [every, TWO_LEGGED_RIG, EXCAVATOR_RIG, GROUND_RIG]]] as const) {
      const motion: IAutoMovieStagedMotion = carryMotion(seed, rigs);
      const player = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
      /** The velocity of every link origin of a body. */
      const velocities = (second: number, side: "left" | "right", number: number): readonly (readonly number[])[] => {
        const body = player.read({ second, side, rates: true }).bodies[number]!;
        if (body.type === "absent") return [];
        return motion.bodies[number]!.rig.links.map((_, link) => Array.from(body.velocities!.subarray(6 * link, 6 * link + 3)));
      };
      for (const [start, end] of [[0, 3], [0.8, 1.3], [1.41, 1.44], [2.05, 2.2]] as const)
        for (const { body, link, acceleration, leap } of bound(motion, start, end, true)) {
          if (link < 0) continue;
          for (let step: number = 0; step < 20; ++step) {
            const [from, to] = [step, step + 1].map((at) => start + ((end - start) * at) / 20) as [number, number];
            const [one, other] = [velocities(from, "right", body)[link], velocities(to, "left", body)[link]];
            if (!one || !other) continue;
            assert.ok(Math.hypot(...one.map((value, axis) => other[axis]! - value)) <= (acceleration * (to - from) + leap) * (1 + 1e-9) + 1e-9);
          }
        }
    }
  });

  test("a steady turn has the speed and the turn of its farthest point", (): void => {
    const motion = alone(hinge([ball(0.2, { x: 0, y: 0.8, z: 0 })]), standing(4), curve("scalar", [0, 4], [[10, (3 * 180) / Math.PI, 0, 0]]));
    for (const [start, end] of [[0, 4], [1, 1.1], [2, 2]] as const) {
      const [{ speed, turn }] = bound(motion, start, end) as [IAutoMovieStagedBound];
      near(speed, 3, 1e-9);
      near(turn, (3 * 180) / Math.PI, 1e-9);
    }
    // Its farthest point is drawn to the hinge by w² r, and the turning velocity stands still.
    const [{ acceleration, spin, leap }] = bound(motion, 1, 1.1) as [IAutoMovieStagedBound];
    near(acceleration, 9, 1e-9);
    assert.equal(spin, 0);
    assert.equal(leap, 0);
    assert.equal(bound(motion, 2, 2)[0]!.acceleration, 0);
  });

  test("a hinge on a turning link changes its axis by the product of both rates", (): void => {
    const rig: IAutoMovieRig = hinge([]);
    const both: IAutoMovieRig = {
      ...rig, links: [...rig.links, { id: "head", mass: null, solids: [] }],
      joints: [...rig.joints!, { ...rig.joints![0]!, id: "nod", parent: "arm", child: "head", motion: { type: "axes", axes: [{ id: "nod", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] } }],
    };
    const base = alone(both, standing(1), curve("scalar", [0, 1], [[0, (2 * 180) / Math.PI, 0, 0]]));
    const motion: IAutoMovieStagedMotion = {
      ...base, curves: [...base.curves, curve("scalar", [0, 1], [[0, (3 * 180) / Math.PI, 0, 0]])], bodies: [{ ...base.bodies[0]!, coordinates: Int32Array.of(2, 3) }],
    };
    near(bound(motion, 0, 1)[0]!.spin, (6 * 180) / Math.PI, 1e-9);
  });

  test("a slide from rest to rest has the acceleration of its law", (): void => {
    const { acceleration, spin } = bound(alone(hinge([]), curve("place", [0, 1], [[0, 0, 3, -2], [0, 0, 0, 0], [0, 0, 0, 0]]), null), 0, 1)[0]!;
    near(acceleration, 6, 1e-9);
    assert.equal(spin, 0);
  });

  test("a thrown ball rises to its top, with a knot there and without", (): void => {
    const [g, time, radius] = [9.81, 1.2, 0.11];
    const rise: number = (g * time) / 2;
    const thrown = (times: readonly number[]): IAutoMovieStagedBound => {
      const rows = times.slice(0, -1).map((start) => [rise * start - (g * start * start) / 2, rise - g * start, -g / 2, 0]);
      return bound(alone({ ...hinge([]), joints: [], links: [{ id: "base", mass: null, solids: [ball(radius, { x: 0, y: 0, z: 0 })] }] },
        curve("place", times, rows.flatMap((row) => [[0, 0, 0, 0], row, [0, 0, 0, 0]])), null), 0, time)[0]!;
    };
    const [cut, whole] = [thrown([0, time / 2, time]), thrown([0, time])];
    for (const one of [cut, whole]) {
      // Over a parabola the way at most h²/8 times its acceleration beyond both ends is met.
      near(one.most.y, (g * time * time) / 8 + radius, 1e-9);
      near(one.speed, rise, 1e-9);
      near(one.least.y, -radius, 1e-9);
      near(one.acceleration, g, 1e-9);
      near(one.leap, 0, 1e-9);
      assert.equal(one.turn, 0);
    }
  });

  test("the excess over the top of an arc falls with the square of the length of the part", (): void => {
    const motion = alone(hinge([ball(0.01, { x: 0, y: 0.99, z: 0 })]), standing(1), curve("scalar", [0, 1], [[(-0.47 * 180) / Math.PI, 180 / Math.PI, 0, 0]]));
    for (const [parts, excess] of [[1, 0.017], [4, 0.0021], [16, 0.00004]] as const) {
      const top: number = Math.max(...Array.from({ length: parts }, (_, part) => bound(motion, part / parts, (part + 1) / parts)[0]!.most.y));
      assert.ok(top >= 1 && top <= 1 + excess);
    }
  });

  test("a wheel that rolls along the bed of a moving lorry keeps to what its rolling gives", (): void => {
    const [radius, half, drives, rolls] = [0.4, 0.1, 5, 2];
    const wheel: IAutoMovieRig = hinge([{ kind: "cylinder", id: "tyre", material: "steel", radius, halfLength: half, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 } } }]);
    const lorry: IAutoMovieRig = { ...hinge([]), id: "lorry", joints: [], links: [{ id: "bed", mass: null, solids: [] }] };
    const drive = (along: number): IAutoMovieStagedMotion => {
      const { bodies: [bed, , , tyre], ...rest } = carryMotion(1, [lorry, lorry, lorry, wheel]);
      const interval = { start: 0, end: 3 };
      return {
        ...rest, interval, events: [], relations: rest.relations.map((one) => ({ ...one, interval })), orders: [{ interval, bodies: Int32Array.of(0, 1) }],
        curves: [
          curve("place", [0, 3], [[0, 0, 0, 0], [1, 0, 0, 0], [0, drives, 0, 0]]), upright(3),
          curve("place", [0, 3], [[0, 0, 0, 0], [radius, 0, 0, 0], [0, along, 0, 0]]), curve("scalar", [0, 3], [[0, ((along / radius) * 180) / Math.PI, 0, 0]]),
        ],
        bodies: [
          { ...bed!, id: "lorry", exists: [interval], placements: [{ type: "free", interval, place: 0, attitude: 1 }] },
          { ...tyre!, id: "wheel", exists: [interval], placements: [{ type: "held", interval, relation: 0, body: 0, link: 0, place: 2, attitude: 1 }], coordinates: Int32Array.of(3) },
        ],
      };
    };
    const parts = (along: number): readonly IAutoMovieStagedBound[] =>
      Array.from({ length: 300 }, (_, part) => bound(drive(along), part / 100, (part + 1) / 100, false, Int32Array.of(1))[0]!);
    const forward = parts(rolls);
    for (const { speed, turn } of forward) {
      assert.ok(speed >= drives + 2 * rolls - 1e-9 && speed <= 9.06);
      near(turn, ((rolls / radius) * 180) / Math.PI, 1e-9);
    }
    const length: number = Math.max(...forward.map(({ most }) => most.z)) - Math.min(...forward.map(({ least }) => least.z));
    assert.ok(length >= 21.8 - 1e-9 && length <= 21.8003);
    for (const { speed } of parts(-rolls)) assert.ok(speed >= drives - 1e-9 && speed <= 5.06);
  });

  test("an interval across a hit has the speed of both sides, and one of no length too", (): void => {
    const motion = alone(hinge([]), curve("place", [0, 1, 2], [[0, 0, 0, 0], [3, -3, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 0]]), null);
    near(bound(motion, 0.9, 1.1)[0]!.speed, 3, 1e-9);
    near(bound(motion, 1, 1)[0]!.speed, 3, 1e-9);
    near(bound(motion, 1, 1.1)[0]!.speed, 1, 1e-9);
    // The hit turns 3 m/s down into 1 m/s up. It counts inside the interval and not at its border.
    near(bound(motion, 0.9, 1.1)[0]!.leap, 4, 1e-9);
    near(bound(motion, 0.9, 1.1)[0]!.acceleration, 0, 1e-9);
    for (const [start, end] of [[1, 1.1], [0.9, 1], [1, 1]] as const) assert.equal(bound(motion, start, end)[0]!.leap, 0);
    near(bound(motion, 0.9, 1.1)[0]!.least.y, 0, 1e-9);
  });

  test("a body counts while it exists, and has no entry where it does not", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(4);
    const interval = { start: 1, end: 2 };
    const short: IAutoMovieStagedMotion = {
      ...motion, orders: [[0, 1], [0, 1, 2], [0, 1]].map((bodies, start) => ({ interval: { start, end: start + 1 }, bodies: Int32Array.from(bodies) })),
      bodies: [...motion.bodies.slice(0, 2), { ...motion.bodies[2]!, exists: [interval], placements: [motion.bodies[2]!.placements[1]!] }],
    };
    assert.deepEqual(bound(short, 0, 0.5).map(({ body }) => body), [0, 1]);
    const [part, all] = [bound(short, 1, 2, false, Int32Array.of(2))[0]!, bound(short, 0, 3, false, Int32Array.of(2))[0]!];
    assert.deepEqual({ ...all, interval }, part);
  });

  test("a curve that comes again has the bounds of the one that is written out", (): void => {
    const rig: IAutoMovieRig = hinge([ball(0.1, { x: 0.2, y: 0.5, z: 0 })]);
    const pass: readonly (readonly number[])[] = [[0, 60, 0, 0], [30, 60, -40, 0]];
    const again = alone(rig, standing(6), { ...curve("scalar", [0, 0.5, 1.5], pass), repeats: { count: 4, rise: Float64Array.of(50) } });
    const whole = alone(rig, standing(6), curve("scalar", [0, 0.5, 1.5, 2, 3, 3.5, 4.5, 5, 6], [0, 1, 2, 3].flatMap((number) => pass.map(([value, ...rest]) => [value! + 50 * number, ...rest]))));
    for (const [start, end] of [[0, 6], [1.2, 1.7], [4.6, 4.9], [1.5, 1.5]] as const) assert.deepEqual(bound(again, start, end, true), bound(whole, start, end, true));
  });

  test("points of loose parts stay inside, in the world and in a moving link", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(6);
    const block = (link: number): IAutoMovieStagedLoose => {
      const wave = (at: number): number => Math.sin(1.7 * at + 0.3);
      return {
        part: 0, interval: { start: 0, end: 3 }, step: 0.25, points: 2, link, error: 0, depth: null,
        places: Float32Array.from({ length: 78 }, (_, at) => wave(at)), speeds: Float32Array.from({ length: 78 }, (_, at) => 4 * wave(at + 90)),
      };
    };
    const player = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
    for (const link of [-1, 3]) {
      const own: IAutoMovieStagedLoose = block(link);
      const draped: IAutoMovieStagedMotion = { ...motion, bodies: motion.bodies.map((body, number) => (number === 1 ? { ...body, loose: [own] } : body)) };
      for (const [start, end] of [[0, 3], [0.6, 0.9], [1.3, 1.31]] as const) {
        const [bare, { least, most }] = [bound(motion, start, end, false, Int32Array.of(1))[0]!, bound(draped, start, end, false, Int32Array.of(1))[0]!];
        assert.ok(least.x <= bare.least.x && most.x >= bare.most.x);
        for (let step: number = 0; step <= 50; ++step) {
          const second: number = start + ((end - start) * step) / 50;
          const at: number = Math.min(11, Math.floor(second / 0.25));
          const u: number = second / 0.25 - at;
          const body = player.read({ second }).bodies[1]!;
          assert.ok(body.type === "present");
          for (const point of [0, 1]) {
            const [x, y, z] = [0, 1, 2].map((axis) => {
              const from: number = 6 * at + 3 * point + axis;
              const [a, b, v, w] = [own.places[from]!, own.places[from + 6]!, 0.25 * own.speeds[from]!, 0.25 * own.speeds[from + 6]!];
              return a + u * (v + u * (3 * (b - a) - 2 * v - w + u * (v + w - 2 * (b - a))));
            }) as [number, number, number];
            const frame = Array.from(body.frames.subarray(7 * Math.max(link, 0), 7 * Math.max(link, 0) + 7)) as [number, number, number, number, number, number, number];
            const arm = turned({ x: frame[3], y: frame[4], z: frame[5], w: frame[6] }, { x, y, z });
            const place = link < 0 ? [x, y, z] : [frame[0] + arm[0], frame[1] + arm[1], frame[2] + arm[2]];
            [least.x, least.y, least.z].forEach((low, axis) => assert.ok(place[axis]! >= low - 1e-10));
            [most.x, most.y, most.z].forEach((high, axis) => assert.ok(place[axis]! <= high + 1e-10));
          }
        }
      }
    }
  });

  test("loose parts have their own acceleration, and jump from one block to the next", (): void => {
    const block = (start: number, speeds: readonly [number, number]): IAutoMovieStagedLoose => ({
      part: 0, interval: { start, end: start + 1 }, step: 1, points: 1, link: -1, error: 0, depth: null,
      places: Float32Array.of(0, 0, 0, 0, 0, 0), speeds: Float32Array.of(speeds[0], 0, 0, speeds[1], 0, 0),
    });
    const base = alone(hinge([]), standing(2), null);
    const motion: IAutoMovieStagedMotion = { ...base, bodies: [{ ...base.bodies[0]!, loose: [block(0, [1, -1]), block(1, [2, -2])] }] };
    // The way s - s² turns back with 2 m/s², and the one after it with 4.
    near(bound(motion, 0, 1)[0]!.acceleration, 2, 1e-9);
    near(bound(motion, 0, 2)[0]!.acceleration, 4, 1e-9);
    near(bound(motion, 0, 2)[0]!.leap, 3, 1e-9);
    assert.equal(bound(motion, 0, 1)[0]!.leap, 0);
  });

  test("a ground keeps its box in the world under each rule of its height", (): void => {
    const plane = { kind: "plane" as const, originHeight: 1, slopeX: 0.5, slopeZ: -0.25 };
    for (const [rule, low, high] of [
      [{ kind: "constant", value: 2 }, 2, 2], [plane, -1, 5],
      [{ kind: "heightfield", originX: 0, originZ: 0, spacingX: 4, spacingZ: 8, columns: 2, rows: 2, samples: [1, 3, -2, 0] }, -2, 3],
      [{
        kind: "graded", extent: { x: 0, z: 0, width: 4, depth: 8 }, tolerance: 0.01,
        relief: { kind: "noise", seed: "0123456789abcdef", originX: 0, originZ: 0, mean: 1, amplitude: 2, wavelength: 3, octaves: 2, roughness: 0.5 },
        beds: [{ polygon: [{ x: 1, z: 1 }, { x: 2, z: 1 }, { x: 2, z: 2 }], height: { ...plane, originHeight: 4 }, margin: 0, cut: 2, fill: 2 }],
      }, -1, 4.75],
    ] as const) {
      const rig: IAutoMovieRig = {
        ...hinge([]), joints: [],
        links: [{ id: "base", mass: null, solids: [{
          kind: "terrain", id: "field", material: "steel",
          ground: {
            kind: "ground", spaceId: "outside", surfaceId: "field", key: "field", holes: [], rule: structuredClone(rule) as never,
            boundary: rule === plane ? [{ x: 0, z: 0 }, { x: 8, z: 0 }, { x: 8, z: 8 }, { x: 0, z: 8 }] : [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 8 }, { x: 0, z: 8 }],
          },
        }] }],
      };
      const { least, most, speed } = bound(alone(rig, standing(2), null), 0.5, 1)[0]!;
      near(least.y, Math.min(0, low), 1e-9);
      near(most.y, high, 1e-9);
      near(most.z, 8, 1e-9);
      assert.equal(speed, 0);
    }
  });

  test("names and the order of the question change nothing, and links are listed when asked", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(5);
    const renamed: IAutoMovieStagedMotion = { ...motion, bodies: motion.bodies.map((body, number) => ({ ...body, id: `q${7 * number}` })) };
    const all = bound(motion, 0.4, 2.2, true);
    assert.deepEqual(bound(renamed, 0.4, 2.2, true), all);
    assert.deepEqual(bound(motion, 0.4, 2.2, true, Int32Array.of(3, 1)), [...all.filter(({ body }) => body === 3), ...all.filter(({ body }) => body === 1)]);
    assert.deepEqual(all.filter(({ body }) => body === 0).map(({ link }) => link), [-1, 0, 1, 2, 3, 4]);
    assert.deepEqual(bound(motion, 0.4, 2.2), all.filter(({ link }) => link === -1));
  });

  test("an interval outside the motion, a turned one and a body that is none are told, and the rest is bounded", (): void => {
    const motion: IAutoMovieStagedMotion = carryMotion(1);
    const kinds = (start: number, end: number, bodies: Int32Array | null = null): readonly string[] =>
      refuseStaged(AutoMovieKinematicsMotionBounding.bound({ motion, interval: { start, end }, bodies, links: false })).map(({ kind }) => kind);
    for (const [start, end] of [[5, 6], [2, 1], [-1, 1]] as const) assert.deepEqual(kinds(start, end), ["range"]);
    assert.deepEqual(kinds(0, 1, Int32Array.of(4)), ["reference"]);
    const read = (start: number, end: number, bodies: Int32Array | null = null) => AutoMovieKinematicsMotionBounding.bound({ motion, interval: { start, end }, bodies, links: false }).value;
    assert.deepEqual(read(2, 1), bound(motion, 1, 2));
    assert.deepEqual(read(-1, 1), bound(motion, 0, 1));
    assert.deepEqual(read(0, 1, Int32Array.of(4, 0)), bound(motion, 0, 1, false, Int32Array.of(0)));
  });
});
