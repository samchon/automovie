import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { SIX_LEGGED_RIG } from "../internal/test/SIX_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { readStaged } from "../internal/test/readStaged";
import { relateBodies } from "../internal/test/relateBodies";
import { AutoMovieKinematicsPoseJoining } from "./AutoMovieKinematicsPoseJoining";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

describe("Curves through solved poses", (): void => {
  const BOOM: number = 1;
  /** Join the boom's value through some seconds; everything else is at rest. */
  const join = (
    seconds: readonly number[], value: (second: number) => number, rate: (second: number) => number,
    more: Partial<AutoMovieKinematicsPoseJoining.IProps> = {},
  ): ((second: number) => number) => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(EXCAVATOR_DIGS_STAGING));
    const zero = { x: 0, y: 0, z: 0 };
    const pose = (second: number): IAutoMovieResolvedPose => ({
      bodies: staging.bodies.map((body, index) => {
        const mine = (coordinate: number): boolean => index === 1 && coordinate === BOOM;
        return {
          body: index, root: { position: zero, rotation: { ...zero, w: 1 } }, velocity: { linear: zero, angular: zero },
          values: Float64Array.from(body.rig.coordinates, (one, number) => (mine(number) ? value(second) : one.rest)),
          rates: Float64Array.from(body.rig.coordinates, (_, number) => (mine(number) ? rate(second) : 0)),
        };
      }),
    });
    const pieces = acceptStaged(AutoMovieKinematicsPoseJoining.join({
      staging, base: null, holders: Int32Array.of(-1, -1), unknowns: [{ body: 1, root: false, coordinates: Int32Array.of(BOOM) }],
      knots: seconds.map((second) => ({ second, before: null, after: pose(second) })), ends: [{ type: "kept" }, { type: "kept" }], ...more,
    }));
    return (second) => evaluateStagedCurve(pieces.find((one) => one.body === 1)?.coordinates[BOOM], second)[0] ?? Number.NaN;
  };

  test("a cubic is met at every second", (): void => {
    const value = (second: number): number => 3 + 2 * second - (second * second) + 0.25 * AutoMovieGeometryMath.pow(second, 3);
    const joined = join([0, 1.5, 4], value, (second) => 2 - 2 * second + 0.75 * (second * second));
    for (const second of [0, 0.4, 1.5, 2.9, 4]) assert.ok(Math.abs(joined(second) - value(second)) < 1e-9);
  });

  test("the error of a sine falls with the fourth power of the step", (): void => {
    const [coarse, fine] = [4, 8].map((count) => {
      const seconds = Array.from({ length: count + 1 }, (_, index) => (4 * index) / count);
      const joined = join(seconds, AutoMovieGeometryMath.sin, AutoMovieGeometryMath.cos);
      return Math.max(...Array.from({ length: 401 }, (_, index) => Math.abs(joined(index / 100) - AutoMovieGeometryMath.sin(index / 100))));
    });
    assert.ok((coarse ?? 0) / (fine ?? 1) > 12 && (coarse ?? 0) / (fine ?? 1) < 20);
  });

  test.each([16, 32])("a correction indexes %i pieces of another body once", (count) => {
    const staging = acceptStaged(readStaged(EXCAVATOR_DIGS_STAGING));
    let reads = 0;
    const base: IAutoMovieResolvedPieces[] = Array.from({ length: count + 1 }, (_, i) => {
      const body = i === count ? 1 : 0;
      const rig = staging.bodies[body]!.rig;
      return {
        get body() { if (body === 0) ++reads; return body; },
        interval: body ? { start: 0, end: 4 } : { start: 4 * i / count, end: 4 * (i + 1) / count },
        holder: -1, place: null, attitude: null, still: Float64Array.from(rig.coordinates, (one) => one.rest),
        coordinates: rig.coordinates.map((_, axis) => axis === BOOM ? {
          kind: "scalar", width: 1, times: Float64Array.of(0, 4), coefficients: Float64Array.of(10, 0, 0, 0),
        } : null),
      };
    });
    const knots = Array.from({ length: count + 1 }, (_, i) => 4 * i / count);
    const read = join(knots, () => 13, () => 0, { base });
    for (const at of knots) assert.equal(read(at), 3);
    assert.ok(reads >= count && reads <= 2 * count, String(reads));
  });

  test("a correction grows out of the base and is nothing at its end", (): void => {
    const interval = { start: 0, end: 4 };
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(EXCAVATOR_DIGS_STAGING));
    const flat = (value: number): IAutoMovieStagedCurve => ({ kind: "scalar", width: 1, times: Float64Array.of(0, 4), coefficients: Float64Array.of(value, 0, 0, 0) });
    const base: readonly IAutoMovieResolvedPieces[] = staging.bodies.map((body, index) => ({
      body: index, interval, holder: -1, place: null, attitude: null, still: Float64Array.from(body.rig.coordinates, (one) => one.rest),
      coordinates: body.rig.coordinates.map((_, number) => (index === 1 && number === BOOM ? flat(10) : null)),
    }));
    const joined = join([2], () => 13, () => 0, { base, ends: [{ type: "nothing", second: 1 }, { type: "nothing", second: 3 }] });
    assert.ok(Math.abs(joined(1)) < 1e-9);
    assert.ok(Math.abs(joined(1.5) - 1.5) < 1e-9);
    assert.ok(Math.abs(joined(2) - 3) < 1e-9);
    assert.ok(Math.abs(joined(3)) < 1e-9);
  });
});

describe("Curves of any rig through solved poses", (): void => {
  const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const UPRIGHT: IAutoMovieQuaternion = { ...ZERO, w: 1 };
  const DEGREES: number = 180 / Math.PI;
  const KEPT = [{ type: "kept" }, { type: "kept" }] as const;

  /** Reproducible numbers from -1 to 1. */
  const draw = (seed: number): (() => number) => {
    let state = seed;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 0x8000_0000 - 1;
    };
  };
  const read = (rigs: readonly IAutoMovieRig[], relations: readonly relateBodies.IRelation[] = []): IAutoMovieResolvedStaging =>
    relateBodies({ bodies: rigs.map((rig) => ({ rig })), relations, end: 4 }).staging;
  const join = (
    props: Pick<AutoMovieKinematicsPoseJoining.IProps, "staging" | "knots" | "unknowns"> & Partial<AutoMovieKinematicsPoseJoining.IProps>,
  ): ReturnType<typeof AutoMovieKinematicsPoseJoining.join> =>
    AutoMovieKinematicsPoseJoining.join({ base: null, holders: Int32Array.of(-1, -1), ends: KEPT, ...props });
  const pose = (values: ArrayLike<number>, rates: ArrayLike<number> | null, more: Partial<IAutoMovieResolvedPose.IBody> = {}): IAutoMovieResolvedPose => ({
    bodies: [{
      body: 0, root: { position: ZERO, rotation: UPRIGHT }, velocity: { linear: ZERO, angular: ZERO },
      values: Float64Array.from(values), rates: rates && Float64Array.from(rates), ...more,
    }],
  });
  const near = (value: number, expected: number, within: number): void =>
    assert.ok(Math.abs(value - expected) <= within, `${value} is not ${expected} within ${within}`);
  /** Numbers for each coordinate of the first body, all 0 but the second. */
  const turned = ({ bodies: [first] }: IAutoMovieResolvedStaging, value: number): Float64Array =>
    Float64Array.from(first?.rig.coordinates ?? [], (_, index) => (index === 1 ? value : 0));
  const alone = (coordinate: number): readonly IAutoMovieResolvedPart.IUnknown[] => [{ body: 0, root: false, coordinates: Int32Array.of(coordinate) }];

  test("cubics are met in every coordinate, alone and over a base", (): void => {
    const random = draw(3);
    for (const rig of [SIX_LEGGED_RIG, FOUR_LEGGED_RIG]) {
      const staging = read([rig]);
      const list = Array.from(staging.bodies[0]?.rig.coordinates ?? [], (_, index) => index);
      const cubics = (size: number): readonly (readonly number[])[] => list.map(() => [size * random(), size * random(), size * random(), size * random()]);
      const at = ([a = 0, b = 0, c = 0, d = 0]: readonly number[], t: number): number => a + t * (b + t * (c + t * d));
      const rate = ([, b = 0, c = 0, d = 0]: readonly number[], t: number): number => b + t * (2 * c + 3 * t * d);
      const [wanted, below] = [cubics(20), cubics(5)];
      const base: readonly IAutoMovieResolvedPieces[] = [{
        body: 0, interval: { start: 0, end: 4 }, holder: -1, place: null, attitude: null, still: new Float64Array(list.length),
        coordinates: below.map((cubic) => ({ kind: "scalar", width: 1, times: Float64Array.of(0, 4), coefficients: Float64Array.from(cubic) })),
      }];
      for (const under of [null, base]) {
        const [joined] = acceptStaged(join({
          staging, base: under, unknowns: [{ body: 0, root: false, coordinates: Int32Array.from(list) }],
          knots: [0, 0.7, 2.9, 4].map((second) => ({ second, before: null, after: pose(wanted.map((one) => at(one, second)), wanted.map((one) => rate(one, second))) })),
        }));
        for (let step = 0; step <= 40; step += 1)
          for (const index of list) {
            const lower = under ? (evaluateStagedCurve(under[0]?.coordinates[index], step / 10)[0] ?? Number.NaN) : 0;
            near((evaluateStagedCurve(joined?.coordinates[index], step / 10)[0] ?? Number.NaN) + lower, at(wanted[index] ?? [], step / 10), 1e-10);
          }
      }
    }
  });

  test("a knot keeps the rate and the place of each side", (): void => {
    const staging = read([SIX_LEGGED_RIG]);
    const still = turned(staging, 0);
    const moved = (value: number, rate: number): IAutoMovieResolvedPose => pose(turned(staging, value), turned(staging, rate));
    const knots = (before: number): readonly AutoMovieKinematicsPoseJoining.IKnot[] => [
      { second: 0, before: null, after: pose(still, still) },
      { second: 1, before: moved(before, 2), after: moved(0.5, -1) },
      { second: 2, before: null, after: pose(still, still) },
    ];
    const curve = acceptStaged(join({ staging, unknowns: alone(1), knots: knots(0.5) }))[0]?.coordinates[1];
    near(evaluateStagedCurve(curve, 1 - 1e-9, 1)[0] ?? 0, 2, 1e-6);
    near(evaluateStagedCurve(curve, 1 + 1e-9, 1)[0] ?? 0, -1, 1e-6);
    const jump = acceptStaged(join({ staging, unknowns: alone(1), knots: knots(0.6) }))[0]?.coordinates[1];
    near(evaluateStagedCurve(jump, 1 - 1e-9)[0] ?? 0, 0.6, 1e-8);
    near(evaluateStagedCurve(jump, 1 + 1e-9)[0] ?? 0, 0.5, 1e-8);
    near(evaluateStagedCurve(jump, 1 - 1e-9, 1)[0] ?? 0, 2, 1e-6);
    near(evaluateStagedCurve(jump, 1 + 1e-9, 1)[0] ?? 0, -1, 1e-6);
  });

  test("a correction that grows has the least acceleration of all with its ends", (): void => {
    const staging = read([SIX_LEGGED_RIG]);
    const [size, rate, seconds] = [0.3, -0.2, 1.25];
    const base: readonly IAutoMovieResolvedPieces[] = [{
      body: 0, interval: { start: 0, end: 4 }, holder: -1, place: null, attitude: null, still: turned(staging, 0), coordinates: Array.from(turned(staging, 0), () => null),
    }];
    const curve = acceptStaged(join({
      staging, base, unknowns: alone(1), ends: [{ type: "nothing", second: 1 }, { type: "kept" }],
      knots: [{ second: 1 + seconds, before: null, after: pose(turned(staging, size), turned(staging, rate)) }],
    }))[0]?.coordinates[1];
    assert.ok(curve);
    assert.deepEqual([...curve.coefficients.slice(0, 2)], [0, 0]);
    const [, , c = 0, d = 0] = curve.coefficients;
    const square = seconds * seconds;
    const cube = AutoMovieGeometryMath.pow(seconds, 3);
    const cost = 4 * c * c * seconds + 12 * c * d * square + 12 * d * d * cube;
    near(cost, (12 * (size * size) - 12 * size * rate * seconds + 4 * (rate * rate) * square) / cube, 1e-9);
  });

  /** A root that turns about two axes at once while its place goes along a cubic. */
  const tumble = (random: () => number): ((second: number) => Partial<IAutoMovieResolvedPose.IBody>) => {
    const [one, two] = [0, 1].map(() => AutoMovieGeometryVector3.scale({ x: random(), y: random(), z: random() }, 1));
    const about = (axis: IAutoMovieVector3, second: number): IAutoMovieQuaternion => {
      const length = AutoMovieGeometryVector3.length(axis);
      const turn = AutoMovieGeometryMath.sin((length * second) / 2) / length;
      return { x: axis.x * turn, y: axis.y * turn, z: axis.z * turn, w: AutoMovieGeometryMath.cos((length * second) / 2) };
    };
    return (second) => {
      assert.ok(one && two);
      const outer = about(one, second);
      return {
        root: { position: { x: second, y: second * second, z: -AutoMovieGeometryMath.pow(second, 3) }, rotation: AutoMovieGeometryQuaternion.multiply(outer, about(two, second)) },
        velocity: {
          linear: { x: 1, y: 2 * second, z: -3 * (second * second) },
          angular: AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(one, AutoMovieGeometryQuaternion.rotateVector(outer, two)), DEGREES),
        },
      };
    };
  };
  const rooted: readonly IAutoMovieResolvedPart.IUnknown[] = [{ body: 0, root: true, coordinates: new Int32Array(0) }];

  test("the error of a turning root falls with the fourth power of the step", (): void => {
    const staging = read([SIX_LEGGED_RIG]);
    const still = turned(staging, 0);
    const move = tumble(draw(5));
    const [coarse = 0, fine = 1] = [4, 8].map((count) => {
      const [joined] = acceptStaged(join({
        staging, unknowns: rooted,
        knots: Array.from({ length: count + 1 }, (_, index) => ({ second: (4 * index) / count, before: null, after: pose(still, still, move((4 * index) / count)) })),
      }));
      return Math.max(...Array.from({ length: 201 }, (_, index) => {
        const second = index / 50;
        const { position, rotation } = move(second).root ?? { position: ZERO, rotation: UPRIGHT };
        evaluateStagedCurve(joined?.place, second).forEach((value, axis) => near(value, [position.x, position.y, position.z][axis] ?? 0, 1e-9));
        const [x = 0, y = 0, z = 0, w = 0] = evaluateStagedCurve(joined?.attitude, second);
        const cosine = Math.abs(x * rotation.x + y * rotation.y + z * rotation.z + w * rotation.w) / AutoMovieGeometryMath.hypot(x, y, z, w);
        return Math.sqrt(Math.max(0, 1 - cosine * cosine));
      }));
    });
    assert.ok(coarse / fine > 11 && coarse / fine < 21, `${coarse} and ${fine}`);
  });

  test("a held body that keeps its place in a swinging link has one constant curve", (): void => {
    const frame = (body: number, link: number): IAutoMovieResolvedFrame => ({ type: "fixed", body, link, site: -1, transform: { position: ZERO, rotation: UPRIGHT } });
    const staging = read([SIX_LEGGED_RIG, GROUND_RIG], [{ id: "carries", a: frame(0, 2), b: frame(1, 0) }]);
    const speeds = turned(staging, 0).map((_, index) => 10 - 7 * index);
    const offset: IAutoMovieVector3 = { x: 0.2, y: -0.1, z: 0.4 };
    const held = (second: number): IAutoMovieResolvedPose => {
      const [carrier] = pose(speeds.map((speed) => speed * second), speeds, tumble(draw(9))(second)).bodies;
      assert.ok(carrier);
      const { frames, velocities } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
        rig: staging.bodies[0]?.rig ?? assert.fail(), pose: carrier, want: { links: Int32Array.of(2), velocities: true },
      }));
      const [x = 0, y = 0, z = 0, qx = 0, qy = 0, qz = 0, qw = 0] = frames.slice(14, 21);
      const [vx = 0, vy = 0, vz = 0, wx = 0, wy = 0, wz = 0] = velocities?.slice(12, 18) ?? [];
      const rotation = { x: qx, y: qy, z: qz, w: qw };
      const arm = AutoMovieGeometryQuaternion.rotateVector(rotation, offset);
      const angular = { x: wx, y: wy, z: wz };
      return {
        bodies: [carrier, {
          body: 1, root: { position: AutoMovieGeometryVector3.add({ x, y, z }, arm), rotation }, values: new Float64Array(0), rates: new Float64Array(0),
          velocity: {
            angular,
            linear: AutoMovieGeometryVector3.add({ x: vx, y: vy, z: vz }, AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.scale(angular, 1 / DEGREES), arm)),
          },
        }],
      };
    };
    const [joined] = acceptStaged(join({
      staging, holders: Int32Array.of(-1, 0), unknowns: [{ body: 1, root: true, coordinates: new Int32Array(0) }],
      knots: [0, 1.5].map((second) => ({ second, before: null, after: held(second) })),
    }));
    let reads = 0;
    const compare = (shared: boolean) => acceptStaged(join({
      base: [joined!],
      staging, holders: Int32Array.of(-1, 0), unknowns: [{ body: 1, root: true, coordinates: new Int32Array(0) }],
      knots: [0, 0.75, 1.5].map((second) => {
        const at = held(second);
        const [carrier, load] = at.bodies;
        const sample = () => ({ bodies: [{ ...carrier!, get root() { ++reads; return carrier!.root; } }, load!] });
        return { second, before: shared ? null : sample(), after: sample() };
      }),
    }));
    const shared = compare(true);
    const once = reads;
    reads = 0;
    assert.deepEqual(compare(false), shared);
    assert.ok(once > 0);
    assert.equal(reads, 2 * once);
    assert.equal(joined?.holder, 0);
    for (let index = 0; index <= 15; index += 1) {
      evaluateStagedCurve(joined?.place, index / 10).forEach((value, axis) => near(value, [offset.x, offset.y, offset.z][axis] ?? 0, 1e-12));
      evaluateStagedCurve(joined?.attitude, index / 10).forEach((value, part) => near(Math.abs(value), part === 3 ? 1 : 0, 1e-12));
    }
  });

  /** The curves of the first body with the kinds of what is told beside them. */
  const told = (answer: ReturnType<typeof join>): readonly [IAutoMovieResolvedPieces | undefined, readonly string[]] => [
    answer.value[0], [...(answer.success ? [] : answer.errors), ...(answer.warnings ?? [])].map(({ kind }) => kind),
  ];

  test("of two poses at one second the later one is played, whatever their order", (): void => {
    const staging = read([SIX_LEGGED_RIG]);
    const at = (second: number, value: number): AutoMovieKinematicsPoseJoining.IKnot => ({ second, before: null, after: pose(turned(staging, value), turned(staging, 0)) });
    const [curves, kinds] = told(join({ staging, unknowns: alone(1), knots: [at(2, 5), at(1, 3), at(0, 1), at(1, 4)] }));
    assert.deepEqual(kinds, ["conflict"]);
    [1, 4, 5].forEach((value, second) => near(evaluateStagedCurve(curves?.coordinates[1], second)[0] ?? 0, value, 1e-12));
  });

  test("an instant without rates is a rest, and one without the body is passed", (): void => {
    const staging = read([SIX_LEGGED_RIG]);
    const at = (second: number, value: number, rate: number | null): AutoMovieKinematicsPoseJoining.IKnot =>
      ({ second, before: null, after: pose(turned(staging, value), rate === null ? null : turned(staging, rate)) });
    const [bare, warned] = told(join({ staging, unknowns: alone(1), knots: [at(0, 0, 0), at(1, 2, null)] }));
    assert.deepEqual(warned, ["missing"]);
    near(evaluateStagedCurve(bare?.coordinates[1], 1)[0] ?? 0, 2, 1e-12);
    near(evaluateStagedCurve(bare?.coordinates[1], 1, 1)[0] ?? 1, 0, 1e-12);
    const [passed, missed] = told(join({ staging, unknowns: alone(1), knots: [at(0, 0, 3), { second: 1, before: null, after: { bodies: [] } }, at(2, 6, 3)] }));
    assert.deepEqual(missed, ["missing"]);
    near(evaluateStagedCurve(passed?.coordinates[1], 1)[0] ?? 0, 3, 1e-12);
    assert.deepEqual(told(join({ staging, unknowns: alone(1), knots: [{ second: 1, before: null, after: { bodies: [] } }] })), [undefined, ["missing"]]);
  });

  test("a correction without time to grow begins with its pose", (): void => {
    const staging = read([SIX_LEGGED_RIG]);
    const [curves, kinds] = told(join({
      staging, unknowns: alone(1), ends: [{ type: "nothing", second: 1 }, { type: "kept" }],
      knots: [1, 2].map((second) => ({ second, before: null, after: pose(turned(staging, 4), turned(staging, 0)) })),
    }));
    assert.deepEqual(kinds, ["conflict"]);
    assert.equal(curves?.interval.start, 1);
    near(evaluateStagedCurve(curves?.coordinates[1], 1)[0] ?? 0, 4, 1e-12);
  });

  test("a root that nothing moves below waits at its nearest pose", (): void => {
    const staging = read([SIX_LEGGED_RIG]);
    const still = turned(staging, 0);
    const root = { position: { x: 1, y: 2, z: 3 }, rotation: UPRIGHT };
    const [curves, kinds] = told(join({
      staging, unknowns: rooted, ends: [{ type: "nothing", second: 0 }, { type: "kept" }], knots: [{ second: 1, before: null, after: pose(still, still, { root }) }],
    }));
    assert.deepEqual(kinds, ["missing"]);
    for (const second of [0, 0.5, 1]) assert.deepEqual([...evaluateStagedCurve(curves?.place, second)], [1, 2, 3]);
  });

  test("a root that its relation gives no link is stated in the world", (): void => {
    const own = (link: number): IAutoMovieResolvedFrame => ({ type: "fixed", body: 0, link, site: -1, transform: { position: ZERO, rotation: UPRIGHT } });
    const staging = read([SIX_LEGGED_RIG], [{ id: "folds", a: own(1), b: own(2) }]);
    const still = turned(staging, 0);
    const root = { position: { x: 1, y: 2, z: 3 }, rotation: UPRIGHT };
    const [curves, kinds] = told(join({ staging, holders: Int32Array.of(0), unknowns: rooted, knots: [{ second: 0, before: null, after: pose(still, still, { root }) }] }));
    assert.deepEqual(kinds, ["unsupported"]);
    assert.equal(curves?.holder, -1);
    assert.deepEqual([...evaluateStagedCurve(curves?.place, 0)], [1, 2, 3]);
  });

  test("a root that is stated in another frame below keeps its movement, and its joints are corrected", (): void => {
    const staging = read([SIX_LEGGED_RIG]);
    const still = turned(staging, 0);
    const steady = (kind: "place" | "attitude", values: readonly number[]): IAutoMovieStagedCurve =>
      ({ kind, width: kind === "place" ? 3 : 4, times: Float64Array.of(0, 4), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])) });
    const base: readonly IAutoMovieResolvedPieces[] = [{
      body: 0, interval: { start: 0, end: 4 }, holder: 7, place: steady("place", [0, 0, 0]), attitude: steady("attitude", [0, 0, 0, 1]), still, coordinates: Array.from(still, () => null),
    }];
    const [curves, kinds] = told(join({
      staging, base, unknowns: [{ body: 0, root: true, coordinates: Int32Array.of(1) }],
      knots: [{ second: 1, before: null, after: pose(turned(staging, 5), still, { root: { position: { x: 1, y: 2, z: 3 }, rotation: UPRIGHT } }) }],
    }));
    assert.deepEqual(kinds, ["conflict"]);
    assert.deepEqual([...evaluateStagedCurve(curves?.place, 1)], [0, 0, 0]);
    assert.deepEqual([...evaluateStagedCurve(curves?.attitude, 1)], [0, 0, 0, 0]);
    near(evaluateStagedCurve(curves?.coordinates[1], 1)[0] ?? 0, 5, 1e-12);

    // Edit and restore parity against fresh join.
    const initial = acceptStaged(join({
      staging, unknowns: alone(1),
      knots: [0, 1, 2].map((second) => ({ second, before: null, after: pose(turned(staging, second * 2), turned(staging, 2)) })),
    }));
    const edited = acceptStaged(join({
      staging, unknowns: alone(1),
      knots: [0, 1, 2].map((second) => ({ second, before: null, after: pose(turned(staging, second * 3), turned(staging, 3)) })),
    }));
    const restored = acceptStaged(join({
      staging, unknowns: alone(1),
      knots: [0, 1, 2].map((second) => ({ second, before: null, after: pose(turned(staging, second * 2), turned(staging, 2)) })),
    }));
    assert.notDeepEqual(edited, initial);
    assert.deepEqual(restored, initial);
  });
});
