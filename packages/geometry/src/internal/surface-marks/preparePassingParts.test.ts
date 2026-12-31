import type {
  IAutoMovieQuaternion,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySurfaceMarks } from "../../space/AutoMovieGeometrySurfaceMarks";

type Triple = readonly [number, number, number];

const UPRIGHT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const vector = ([x, y, z]: Triple): IAutoMovieVector3 => ({ x, y, z });

/** The turn about a unit axis by some degrees. */
function turnAbout([x, y, z]: Triple, degrees: number): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  const sine: number = Math.sin(half);
  return { x: x * sine, y: y * sine, z: z * sine, w: Math.cos(half) };
}

/** The columns of the matrix of a unit quaternion: where it takes the three axes. */
function axesOf({ x, y, z, w }: IAutoMovieQuaternion): readonly [Triple, Triple, Triple] {
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)],
    [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)],
    [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)],
  ];
}

function turn(rotation: IAutoMovieQuaternion, [x, y, z]: Triple): Triple {
  const [a, b, c] = axesOf(rotation);
  return [0, 1, 2].map((i) => a[i]! * x + b[i]! * y + c[i]! * z) as unknown as Triple;
}

/** The turn `b` and then the turn `a`. */
function chain(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

const plus = (a: Triple, b: Triple): Triple => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const minus = (a: Triple, b: Triple): Triple => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** All corners of a box with its middle at the origin. */
const cornersOf = ([x, y, z]: Triple): readonly Triple[] =>
  [-x, x].flatMap((a) => [-y, y].flatMap((b) => [-z, z].map((c): Triple => [a, b, c])));

const PLACE: Triple = [0.3, 0.1, -0.2];
const PLACED: IAutoMovieQuaternion = turnAbout([0, 0, 1], 30);
const shared = { id: "solid", material: "steel", transform: { position: vector(PLACE), rotation: PLACED } } as const;

/** A solid with what an independent scan has to know of it, along its own axes. */
interface ICase {
  readonly solid: IAutoMovieRigSolid;

  /** Its middle. */
  readonly middle: Triple;

  /** Its widths. */
  readonly widths: Triple;

  /** Points about its middle whose ways are the greatest ones of its surface. */
  readonly points: readonly Triple[];
}

const BLADE: Triple = [0.02, 0.3, 0.1];

const box = (half: Triple): IAutoMovieRigSolid => ({ ...shared, kind: "box", halfExtents: vector(half) });

const hull = (points: readonly Triple[]): IAutoMovieRigSolid => ({ ...shared, kind: "hull", points: points.map(vector) });

const mesh = (points: readonly Triple[]): IAutoMovieRigSolid => ({
  ...shared,
  kind: "mesh",
  positions: Float64Array.from(points.flat()),
  // The faces x = least, x = most, y = least, y = most, z = least and z = most in the order of `cornersOf`.
  indices: Uint32Array.of(
    0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3,
  ),
  closed: true,
});

const OCTAHEDRON: readonly Triple[] = [
  [0.1, 0, 0], [-0.1, 0, 0], [0, 0.2, 0], [0, -0.2, 0], [0, 0, 0.3], [0, 0, -0.3],
];

const CASES: Readonly<Record<"sphere" | "capsule" | "cylinder" | "box" | "hull" | "mesh", ICase>> = {
  // A ball about a point goes as far as that point.
  sphere: { solid: { ...shared, kind: "sphere", radius: 0.1 }, middle: [0, 0, 0], widths: [0.2, 0.2, 0.2], points: [[0, 0, 0]] },
  capsule: {
    solid: { ...shared, kind: "capsule", radius: 0.05, halfLength: 0.2 }, middle: [0, 0, 0], widths: [0.1, 0.5, 0.1],
    points: [[0, -0.2, 0], [0, 0.2, 0]],
  },
  cylinder: {
    solid: { ...shared, kind: "cylinder", radius: 0.3, halfLength: 0.05 }, middle: [0, 0, 0], widths: [0.6, 0.1, 0.6],
    points: Array.from({ length: 64 }, (_, i) => (i * Math.PI) / 32).flatMap((angle) =>
      [-0.05, 0.05].map((y): Triple => [0.3 * Math.cos(angle), y, 0.3 * Math.sin(angle)])),
  },
  box: { solid: box(BLADE), middle: [0, 0, 0], widths: [0.04, 0.6, 0.2], points: cornersOf(BLADE) },
  hull: { solid: hull(OCTAHEDRON), middle: [0, 0, 0], widths: [0.2, 0.4, 0.6], points: OCTAHEDRON },
  // A box whose origin is a corner of it.
  mesh: {
    solid: mesh(cornersOf([0.05, 0.1, 0.2]).map((point) => plus(point, [0.05, 0.1, 0.2]))),
    middle: [0.05, 0.1, 0.2], widths: [0.1, 0.2, 0.4], points: cornersOf([0.05, 0.1, 0.2]),
  },
};

interface IMove {
  readonly shift: Triple;
  readonly axis: Triple;
  readonly degrees: number;
}

const START: Triple = [1, 2, 3];
const FACING: IAutoMovieQuaternion = turnAbout([0, 0, 1], 10);

function placesOf({ shift, axis, degrees }: IMove): readonly [IAutoMovieRigidTransform, IAutoMovieRigidTransform] {
  return [
    { position: vector(START), rotation: FACING },
    { position: vector(plus(START, shift)), rotation: chain(turnAbout(axis, degrees), FACING) },
  ];
}

/** The edges that show a solid: a sixth of each width, and none finer than for a tenth of the greatest one. */
const edgesOf = ({ widths }: ICase): Triple =>
  widths.map((width) => Math.max(width, 0.1 * Math.max(...widths)) / 6) as unknown as Triple;

/**
 * Step through a movement in 1024 parts and read the greatest speed of a point, in edges for the whole movement.
 *
 * The middle goes straight on and the solid turns evenly. Each step is read in the axes at its half.
 */
function scan(one: ICase, { shift, axis, degrees }: IMove): number {
  const steps: number = 1024;
  const edges: Triple = edgesOf(one);
  const inLink: Triple = plus(PLACE, turn(PLACED, one.middle));
  const facingAt = (share: number): IAutoMovieQuaternion => chain(turnAbout(axis, degrees * share), FACING);
  const first: Triple = plus(START, turn(facingAt(0), inLink));
  const way: Triple = minus(plus(plus(START, shift), turn(facingAt(1), inLink)), first);
  let most: number = 0;
  for (let step: number = 0; step < steps; ++step) {
    const before: IAutoMovieQuaternion = chain(facingAt(step / steps), PLACED);
    const after: IAutoMovieQuaternion = chain(facingAt((step + 1) / steps), PLACED);
    const axes = axesOf(chain(facingAt((step + 0.5) / steps), PLACED));
    for (const point of one.points) {
      const off: Triple = minus(turn(after, point), turn(before, point));
      const speed: Triple = [way[0] + steps * off[0], way[1] + steps * off[1], way[2] + steps * off[2]];
      const shares: readonly number[] = axes.map((along, i) =>
        (along[0] * speed[0] + along[1] * speed[1] + along[2] * speed[2]) / edges[i]!);
      most = Math.max(most, Math.hypot(...shares));
    }
  }
  return most;
}

const Z: Triple = [0, 0, 1];
const SHIFT: Triple = [0.5, 0.02, -0.1];
const degreesOf = (degrees: number): number => (degrees * Math.PI) / 180;

describe("how often a passing solid has to be read", (): void => {
  test("a movement without a turn is divided by its way along the axes of the solid", (): void => {
    for (const [kind, one] of Object.entries(CASES)) {
      const move: IMove = { shift: SHIFT, axis: Z, degrees: 0 };
      const parts: number = AutoMovieGeometrySurfaceMarks.preparePassingParts(one.solid)(...placesOf(move), null);
      const least: number = scan(one, move);
      assert.ok(least > 5, `${kind} ${least}`);
      assert.equal(parts, Math.ceil(least), kind);
    }
  });

  test("no point of a turning solid passes an edge within a part, and few parts are too many", (): void => {
    const moves: readonly IMove[] = [
      { shift: [0, 0, 0], axis: Z, degrees: 20 },
      { shift: SHIFT, axis: Z, degrees: 20 },
      // The thin side of the blade points along the way only in the middle of the turn.
      { shift: [Math.cos(degreesOf(100)), Math.sin(degreesOf(100)), 0], axis: Z, degrees: 120 },
      { shift: SHIFT, axis: [0.6, 0, 0.8], degrees: 75 },
    ];
    for (const [kind, one] of Object.entries(CASES))
      for (const [number, move] of moves.entries()) {
        // The last one spins the cylinder too, which the scan of its rim would count.
        if (kind === "cylinder" && number === 3) continue;
        const [from, to] = placesOf(move);
        const parts: number = AutoMovieGeometrySurfaceMarks.preparePassingParts(one.solid)(from, to, null);
        const least: number = scan(one, move);
        assert.ok(parts >= least - 1e-9, `${kind} ${number}: ${parts} of ${least}`);
        // The points of a hull may leave the corners of its box empty.
        if (kind === "hull") continue;
        const inLink: Triple = plus(PLACE, turn(PLACED, one.middle));
        const way: Triple = plus(move.shift, minus(
          turn(chain(turnAbout(move.axis, move.degrees), FACING), inLink), turn(FACING, inLink)));
        const bow: number = Math.hypot(...way) * (1 - Math.cos(degreesOf(move.degrees) / 2));
        // Each axis is bounded alone, which adds up to the root of 3 at most, and the way may turn by its bow.
        assert.ok(parts <= Math.ceil(2 * (least + bow / Math.min(...edgesOf(one)))), `${kind} ${number}: ${parts} of ${least}`);
      }
  });

  test("a hull and a mesh with the corners of a box need as many parts as the box", (): void => {
    const [asBox, asHull, asMesh] = [box(BLADE), hull(cornersOf(BLADE)), mesh(cornersOf(BLADE))]
      .map((solid) => AutoMovieGeometrySurfaceMarks.preparePassingParts(solid));
    for (const axis of [Z, [0.6, 0, 0.8], [0, 1, 0]] as const)
      for (const degrees of [0, 33, 150]) {
        const [from, to] = placesOf({ shift: SHIFT, axis, degrees });
        const parts: number = asBox!(from, to, null);
        assert.ok(parts > 1);
        assert.equal(asHull!(from, to, null), parts);
        assert.equal(asMesh!(from, to, null), parts);
      }
  });

  test("the ridge between two readings of a ball stays below a seventieth of its radius", (): void => {
    const radius: number = 0.375;
    const partsOf = AutoMovieGeometrySurfaceMarks.preparePassingParts({
      kind: "sphere", id: "ball", material: "steel", radius, transform: { position: vector([0, 0, 0]), rotation: UPRIGHT },
    });
    for (const [way, expected] of [[0.01, 1], [0.375, 3], [1, 8], [7.3, 59]] as const) {
      const parts: number = partsOf(
        { position: vector([0, 0, 0]), rotation: UPRIGHT },
        { position: vector([0, 0, way]), rotation: UPRIGHT },
        null,
      );
      assert.equal(parts, expected);
      const half: number = way / parts / 2;
      assert.ok(radius - Math.sqrt(radius * radius - half * half) < radius / 70);
    }
  });

  test("a thin solid still covers its last place after each part, down to half a percent of its width", (): void => {
    const transform: IAutoMovieRigidTransform = { position: vector([0, 0, 0]), rotation: UPRIGHT };
    const base = { id: "thin", material: "steel", transform } as const;
    const partsOver = (solid: IAutoMovieRigSolid): number =>
      AutoMovieGeometrySurfaceMarks.preparePassingParts(solid)(
        { position: vector([0, 0, 0]), rotation: UPRIGHT }, { position: vector([1, 0, 0]), rotation: UPRIGHT }, null);
    const sheet = (width: number): IAutoMovieRigSolid =>
      ({ ...base, kind: "box", halfExtents: vector([width / 2, 0.05, 0.3]) });
    for (const width of [0.021, 0.019, 0.01, 0.004, 0.0031, 0.003]) {
      const step: number = 1 / partsOver(sheet(width));
      // A step as wide as the sheet leaves no gap, and one of half that width keeps a round edge joined too.
      assert.ok(step <= width / 2 + 1e-12, `${width}: ${step}`);
    }
    // 3 mm are half a percent of 0.6 m. A thinner sheet leaves gaps of less than half of that.
    for (const width of [0.0029, 0.001, 0]) {
      const step: number = 1 / partsOver(sheet(width));
      assert.ok(step - width <= 0.0015 && step > 0.00149, `${width}: ${step}`);
    }
    const rod: IAutoMovieRigSolid = { ...base, kind: "capsule", radius: 0.002, halfLength: 0.3 };
    assert.ok(1 / partsOver(rod) <= 0.002 + 1e-12);
  });

  test("a round solid that spins about its own axis is read once, and a tumbling one oftener", (): void => {
    // The axis of a wheel that rolls along x lies along z.
    const transform: IAutoMovieRigidTransform = { position: vector([0, 0, 0]), rotation: turnAbout([1, 0, 0], 90) };
    const from: IAutoMovieRigidTransform = { position: vector([0, 0.3, 0]), rotation: UPRIGHT };
    const base = { id: "round", material: "rubber", transform } as const;
    const wheel: IAutoMovieRigSolid = { ...base, kind: "cylinder", radius: 0.3, halfLength: 0.1 };
    const roll: IAutoMovieRigSolid = { ...base, kind: "capsule", radius: 0.3, halfLength: 0.4 };
    for (const solid of [wheel, roll]) {
      const partsOf = AutoMovieGeometrySurfaceMarks.preparePassingParts(solid);
      assert.equal(partsOf(from, { ...from, rotation: turnAbout(Z, 90) }, null), 1);
      assert.ok(partsOf(from, { ...from, rotation: turnAbout([1, 0, 0], 90) }, null) > 1);
    }
    const ball = AutoMovieGeometrySurfaceMarks.preparePassingParts({ ...base, kind: "sphere", radius: 0.3 });
    assert.equal(ball(from, { ...from, rotation: turnAbout([0.6, 0, 0.8], 90) }, null), 1);
  });

  test("a movement counts only where it can reach the surface", (): void => {
    const within: AutoMovieGeometrySurfaceMarks.IBox = { min: vector([-1, -1, -1]), max: vector([1, 1, 1]) };
    const at = (...position: Triple): IAutoMovieRigidTransform => ({ position: vector(position), rotation: UPRIGHT });
    const transform: IAutoMovieRigidTransform = at(0, 0, 0);
    const ball = AutoMovieGeometrySurfaceMarks.preparePassingParts({
      kind: "sphere", id: "ball", material: "steel", radius: 0.1, transform,
    });
    for (const axis of [0, 1, 2])
      for (const side of [-10, 10]) {
        const [from, to]: [number, number, number][] = [[0, 0, 0], [0, 0, 0]];
        from![axis] = to![axis] = side;
        to![(axis + 1) % 3] = 2;
        assert.equal(ball(at(...from!), at(...to!), within), 1);
        assert.ok(ball(at(...from!), at(...to!), null) > 1);
      }
    // Neither end touches the surface.
    assert.ok(ball(at(-5, 0, 0), at(5, 0, 0), within) >= 300);
    // The tip of a bar reaches 1 m past its middle.
    const bar = AutoMovieGeometrySurfaceMarks.preparePassingParts({
      kind: "box", id: "bar", material: "steel", transform, halfExtents: vector([1, 0.05, 0.05]),
    });
    const swing = (x: number): number =>
      bar(at(x, 0, 0), { ...at(x, 0, 0), rotation: turnAbout(Z, 90) }, within);
    assert.ok(swing(1.9) > 1);
    assert.equal(swing(2.1), 1);
  });

  test("a ground and a solid without an extent need no more readings", (): void => {
    const ground: IAutoMovieRigSolid = {
      id: "ground", material: "soil", kind: "terrain",
      ground: {
        kind: "ground", key: "floor", spaceId: "field", surfaceId: "floor", holes: [],
        rule: { kind: "constant", value: 0 },
        boundary: [{ x: -2, z: -2 }, { x: 2, z: -2 }, { x: 2, z: 2 }, { x: -2, z: 2 }],
      },
    };
    for (const solid of [ground, hull([[0.1, 0.2, 0.3]])])
      assert.equal(
        AutoMovieGeometrySurfaceMarks.preparePassingParts(solid)(
          ...placesOf({ shift: [100, 0, 0], axis: Z, degrees: 90 }), null),
        1,
      );
  });

  test("one preparation reads the solid once for all movements, and an undone edit answers as before", (): void => {
    let reads: number = 0;
    const counted = (points: readonly Triple[]): IAutoMovieRigSolid => ({
      ...shared,
      kind: "hull",
      points: new Proxy(points.map(vector), {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      }),
    });
    const answer = (points: readonly Triple[]): readonly number[] => {
      reads = 0;
      const partsOf = AutoMovieGeometrySurfaceMarks.preparePassingParts(counted(points));
      assert.equal(reads, points.length);
      const parts: readonly number[] = Array.from({ length: 50 }, (_, i) =>
        partsOf(...placesOf({ shift: [0.01 * i, 0, 0], axis: Z, degrees: i }), null));
      assert.equal(reads, points.length);
      return parts;
    };
    const base: readonly number[] = answer(OCTAHEDRON);
    assert.notDeepEqual(answer(OCTAHEDRON.map(([x, y, z]): Triple => [x / 4, y / 4, z / 4])), base);
    assert.deepEqual(answer(OCTAHEDRON), base);
  });
});
