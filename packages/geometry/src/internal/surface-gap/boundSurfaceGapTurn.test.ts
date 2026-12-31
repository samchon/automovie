import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieRigSolid,
  IAutoMovieRigSolidMesh,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { createRandom } from "../counter-random/createRandom";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapPoints } from "./ISurfaceGapPoints";
import type { ISurfaceGapTurn } from "./ISurfaceGapTurn";
import { boundSurfaceGapTurn } from "./boundSurfaceGapTurn";
import { createSurfaceGapWorkspace } from "./createSurfaceGapWorkspace";
import { prepareSurfaceGap } from "./prepareSurfaceGap";

type Triangle = readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];

const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const STILL: IAutoMovieRigidTransform = { position: at(0, 0, 0), rotation: { x: 0, y: 0, z: 0, w: 1 } };
const base = { id: "solid", material: "wood", transform: STILL };
const degrees = (angle: number): number => angle * Math.PI / 180;
const quad = (a: IAutoMovieVector3, b: IAutoMovieVector3, c: IAutoMovieVector3, d: IAutoMovieVector3): Triangle[] => [[a, b, c], [a, c, d]];
/** A level rectangle at the height 0. */
const level = (x0: number, x1: number, z0: number = -1, z1: number = 1): Triangle[] =>
  quad(at(x0, 0, z0), at(x0, 0, z1), at(x1, 0, z1), at(x1, 0, z0));

/** Triangles as a mesh, all lengths times `size`. */
function mesh(triangles: readonly Triangle[], transform: IAutoMovieRigidTransform = STILL, size: number = 1): IAutoMovieRigSolidMesh {
  const positions: number[] = triangles.flat().flatMap(({ x, y, z }) => [x * size, y * size, z * size]);
  return {
    ...base, transform, kind: "mesh", closed: false,
    positions: Float64Array.from(positions), indices: Uint32Array.from(positions.slice(0, positions.length / 3), (_, i) => i),
  };
}

/** A square of `2 n^2` triangles over cells of the given width, with a height at each knot. */
function field(n: number, cell: number, height: (i: number, j: number) => number = () => 0): Triangle[] {
  const knot = (i: number, j: number): IAutoMovieVector3 => at((i - n / 2) * cell, height(i, j), (j - n / 2) * cell);
  return Array.from({ length: n * n }, (_, k) => [Math.floor(k / n), k % n] as const)
    .flatMap(([i, j]) => quad(knot(i, j), knot(i, j + 1), knot(i + 1, j + 1), knot(i + 1, j)));
}

const RIDGE: readonly Triangle[] = [
  ...level(-1, 1),
  ...quad(at(-0.0025, 0, -1), at(-0.0025, 0, 1), at(0, 0.01, 1), at(0, 0.01, -1)),
  ...quad(at(0.0025, 0, -1), at(0.0025, 0, 1), at(0, 0.01, 1), at(0, 0.01, -1)),
];
const VALLEY: readonly Triangle[] = [
  ...level(0, 2),
  ...quad(at(0, 0, -1), at(0, 0, 1), at(0, 2, 1), at(0, 2, -1)),
];
/** Two level faces 40 mm apart. */
const SLOT: readonly Triangle[] = [...level(-1, 0), ...level(0.04, 1)];

function prepare(source: IAutoMovieRigSolid | ISurfaceGapPoints): ISurfaceGapBody {
  const read = prepareSurfaceGap(source);
  assert.ok(read.success, JSON.stringify(read));
  return read.value;
}
function follow(source: IAutoMovieRigSolid | ISurfaceGapPoints, from: IAutoMovieVector3, to: IAutoMovieVector3, beside?: number): ISurfaceGapTurn {
  const body = prepare(source);
  return boundSurfaceGapTurn(body, from, to, createSurfaceGapWorkspace([body]), beside);
}
/** A ground over the plan from the origin, with a height at each knot, 1 m apart. */
function terrain(columns: number, rows: number, samples: readonly number[], depth?: number): IAutoMovieRigSolid {
  const [x, z] = [columns - 1, rows - 1];
  return {
    kind: "terrain", id: "ground", material: "soil",
    ground: {
      kind: "ground", spaceId: "field", surfaceId: "floor", key: "floor", holes: [], ...(depth === undefined ? {} : { depth }),
      rule: { kind: "heightfield", originX: 0, originZ: 0, spacingX: 1, spacingZ: 1, columns, rows, samples: [...samples] },
      boundary: [{ x: 0, z: 0 }, { x, z: 0 }, { x, z }, { x: 0, z }],
    },
  };
}
/** Level but for one knot at a corner, which puts the ground up to 0.1 beside its triangles there. */
const PLAIN: readonly number[] = Array.from({ length: 45 }, (_, k) => (k === 8 ? 0.4 : 0));
const near = (actual: number | null, expected: number, tolerance: number = 1e-5): void =>
  assert.ok(actual !== null && Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);
const angle = (a: IAutoMovieVector3, b: IAutoMovieVector3): number => Math.atan2(AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(a, b)), AutoMovieGeometryVector3.dot(a, b));

describe("boundSurfaceGapTurn over triangles", () => {
  it("gives no turn over level triangles, however many there are", () => {
    for (const n of [1, 10]) {
      const read = follow(mesh(field(n, 2 / n)), at(-0.43, 0.1, 0.17), at(0.51, 0.1, 0.29));
      assert.equal(read.change, null);
      near(AutoMovieGeometryVector3.distance(read.normal!, at(0, 1, 0)), 0, 1e-12);
      near(read.turn, 0, 1e-10);
      assert.deepEqual([read.alone.from, read.alone.to], [0, 1]);
      assert.ok(read.least <= 0.1 && read.most >= 0.1);
      near(read.least, 0.1, 1e-10);
      near(read.most, 0.1, 1e-10);
    }
  });

  it("tells where a ball leaves a face over its edge and how far the normal bends there", () => {
    // A step down: a level face that ends at x = 0, and the wall below its edge.
    const step = mesh([...level(-1, 0), ...quad(at(0, 0, -1), at(0, 0, 1), at(0, -1, 1), at(0, -1, -1))]);
    const read = follow(step, at(-0.1, 0.1, 0.2), at(0.1, 0.1, 0.2));
    assert.equal(read.change?.type, "bend");
    near(read.alone.to, 0.5);
    near(read.change.by, 0.5);
    near(read.alone.turn, 0);
    near(read.turn, degrees(45));
    near(read.least, 0.1);
    near(read.most, Math.sqrt(0.02));
  });

  it("tells the jump in a valley, where the wall becomes nearer than the floor", () => {
    const read = follow(mesh(VALLEY), at(0.3, 0.1, 0.1), at(0.05, 0.1, 0.1));
    assert.equal(read.change?.type, "jump");
    near(read.alone.to, 0.8);
    near(read.change.by, 0.8);
    assert.ok(read.alone.to <= 0.8 && 0.8 <= read.change.by!);
    near(read.alone.turn, 0);
    near(read.turn, degrees(90));
    near(read.least, 0.05);
    near(read.most, 0.1);
  });

  it("follows the normal over both edges of a slot", () => {
    const across = follow(mesh(SLOT), at(-0.05, 0.1, 0.1), at(0.09, 0.1, 0.1));
    assert.equal(across.change?.type, "bend");
    near(across.alone.to, 0.05 / 0.14);
    near(across.turn, Math.atan(0.2));
    near(across.least, 0.1);
    near(across.most, Math.sqrt(0.0104));

    // From above the slot the first edge alone is the nearest up to the middle.
    const within = follow(mesh(SLOT), at(0.005, 0.1, 0.1), at(0.035, 0.1, 0.1));
    assert.equal(within.change?.type, "jump");
    near(within.alone.to, 0.5);
    near(within.change.by, 0.5);
    near(within.alone.turn, Math.atan(0.2) - Math.atan(0.05));
    near(within.turn, Math.atan(0.2) + Math.atan(0.05));
  });

  it("finds a ridge that is far thinner than the way, at every size and in a turned frame", () => {
    // Over the floor the distance is 0.1. The top of the ridge is as near at x^2 = 0.1^2 - 0.09^2.
    const away = Math.sqrt(0.0019);
    const check = (read: ISurfaceGapTurn, size: number, up: IAutoMovieVector3): void => {
      assert.equal(read.change?.type, "jump");
      near(AutoMovieGeometryVector3.distance(read.normal!, up), 0, 1e-9);
      near(read.alone.to, (0.1 - away) / 0.2);
      near(read.change.by, (0.1 - away) / 0.2);
      near(read.turn, Math.asin(away / 0.1));
      near(read.least / size, 0.09);
      near(read.most / size, 0.1);
    };
    for (const exponent of [-300, 0, 300]) {
      const size = powerOfTwo(exponent);
      check(follow(mesh(RIDGE, STILL, size), at(-0.1 * size, 0.1 * size, 0.1 * size), at(0.1 * size, 0.1 * size, 0.1 * size)), size, at(0, 1, 0));
    }
    const rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle(at(1, 2, -0.5))(70);
    const transform = { position: at(3, -2, 5), rotation };
    const carry = (point: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryVector3.add(transform.position, AutoMovieGeometryQuaternion.rotateVector(rotation, point));
    check(follow(mesh(RIDGE, transform), carry(at(-0.1, 0.1, 0.1)), carry(at(0.1, 0.1, 0.1))), 1, AutoMovieGeometryQuaternion.rotateVector(rotation, at(0, 1, 0)));
  });

  it("goes on with the face that stays the nearest when the way begins in a tie", () => {
    const read = follow(mesh(VALLEY), at(0.1, 0.1, 0.1), at(0.3, 0.1, 0.1));
    near(AutoMovieGeometryVector3.distance(read.normal!, at(0, 1, 0)), 0, 1e-9);
    near(read.alone.from, 0);
    assert.equal(read.alone.to, 1);
    near(read.alone.turn, 0);
    assert.equal(read.change, null);
    // The wall counts for the whole way, because it is as near at the begin.
    near(read.turn, degrees(90));
  });

  it("leaves no part to one face along a tie that lasts", () => {
    const read = follow(mesh(VALLEY), at(0.1, 0.1, -0.2), at(0.1, 0.1, 0.3));
    assert.deepEqual([read.alone.from, read.alone.to], [0, 0]);
    assert.deepEqual(read.change, { type: "jump", by: null });
    near(read.turn, degrees(90));
    near(read.least, 0.1);
    near(read.most, 0.1);
  });

  it("counts a corner that is exactly as near for one moment, and none that stays farther", () => {
    // The apex is 3 below and 4 beside the middle of a way at the height 5, so exactly 5 away.
    const spike: Triangle = [at(0, 2, 4), at(0, 3, 9), at(1, 3, 9)];
    const source = mesh([...level(-20, 20, -15, 25), spike]);
    const pass = (height: number): ISurfaceGapTurn => follow(source, at(-1, height, 0), at(1, height, 0));

    const grazed = pass(5);
    assert.deepEqual(grazed.change, { type: "jump", by: null });
    assert.ok(grazed.alone.to <= 0.5);
    near(grazed.alone.to, 0.5);
    near(grazed.turn, Math.acos(3 / 5));
    near(grazed.alone.turn, 0);

    // x^2 + 3.001^2 + 4^2 = 5.001^2 where the apex takes over.
    const taken = pass(5.001);
    const share = (1 - Math.sqrt(0.004)) / 2;
    assert.equal(taken.change?.type, "jump");
    near(taken.alone.to, share);
    near(taken.change.by, share);

    const missed = pass(4.999);
    assert.equal(missed.change, null);
    near(missed.turn, 0);
  });

  it("proves no direction where the centre comes to the surface", () => {
    const through = follow(mesh(level(-1, 1)), at(0.1, 0.5, 0.2), at(0.1, -0.5, 0.2));
    assert.deepEqual(through.change, { type: "surface", by: null });
    near(through.alone.to, 0.5);
    assert.ok(through.alone.to <= 0.5);
    assert.deepEqual([through.turn, through.least], [Math.PI, 0]);
    near(through.most, 0.5);

    const begun = follow(mesh(level(-1, 1)), at(0.1, 0, 0.2), at(0.1, 0.5, 0.2));
    assert.equal(begun.normal, null);
    assert.deepEqual(begun.change, { type: "surface", by: null });
    assert.deepEqual([begun.alone.to, begun.turn, begun.least], [0, Math.PI, 0]);
    assert.ok(begun.most >= 0.5);
  });

  it("lets the walls of a ground go on below their stated end", () => {
    const boundary = [{ x: -2, z: -2 }, { x: 2, z: -2 }, { x: 2, z: 2 }, { x: -2, z: 2 }];
    const source: IAutoMovieRigSolid = {
      kind: "terrain", id: "ground", material: "soil",
      ground: { kind: "ground", spaceId: "field", surfaceId: "floor", key: "floor", rule: { kind: "constant", value: 0 }, boundary, holes: [] },
    };
    const { floor } = prepare(source);
    assert.ok(floor !== null && floor > -50);
    const read = follow(source, at(2.1, -1, 0.3), at(2.1, -60, 0.7));
    near(AutoMovieGeometryVector3.distance(read.normal!, at(1, 0, 0)), 0, 1e-9);
    assert.equal(read.change, null);
    near(read.turn, 0);
    near(read.least, 0.1);
    near(read.most, 0.1);
  });

  it("holds against all triangles at many places of random ways over bumps", () => {
    const { float } = createRandom("00000000000000a7");
    const bumps = field(6, 0.5, (i, j) => 0.3 * float(7 * i + j));
    const body = prepare(mesh(bumps));
    const work = createSurfaceGapWorkspace([body]);
    for (let round = 0; round < 12; ++round) {
      const draw = (k: number): number => float(100 + 6 * round + k);
      const place = (k: number): IAutoMovieVector3 => at(2 * draw(k) - 1, 0.45 + 0.3 * draw(k + 1), 2 * draw(k + 2) - 1);
      const [from, to] = [place(0), place(3)];
      const read = boundSurfaceGapTurn(body, from, to, work);
      const samples = Array.from({ length: 2001 }, (_, i) => {
        const share = i / 2000;
        const centre = AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.scale(from, 1 - share), AutoMovieGeometryVector3.scale(to, share));
        return { share, ...nearestOf(bumps, centre) };
      });
      let widest = 0;
      for (const { share, vector, distance } of samples) {
        const turned = angle(vector, read.normal!);
        widest = Math.max(widest, turned);
        assert.ok(turned <= read.turn + 1e-9, `${turned} at ${share} is above ${read.turn}`);
        assert.ok(read.least <= distance + 1e-12 && distance <= read.most + 1e-12);
        if (share >= read.alone.from && share <= read.alone.to) assert.ok(turned <= read.alone.turn + 1e-9);
      }
      // Between two samples the normal turns by at most the way over the distance, about 0.01.
      near(widest, read.turn, 0.03);
      const inside = samples.filter(({ share }) => share > read.alone.from + 1e-4 && share < read.alone.to - 1e-4);
      assert.ok(new Set(inside.map(({ feature }) => feature)).size <= 1);
    }
  });

  it("reads the triangles beside the way and not those of the whole surface", () => {
    const count = (n: number, run: (body: ISurfaceGapBody) => void): number => {
      const body = prepare(mesh(field(n, 0.125)));
      let reads = 0;
      const corners = new Proxy(body.corners, {
        get: (target, key) => {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key) as unknown;
        },
      });
      run({ ...body, corners });
      return reads;
    };
    // A quarter of the smaller surface.
    const limit = 9 * 2 * 32 * 32 / 4;
    for (const n of [32, 64]) {
      const reads = count(n, (body) => {
        const read = boundSurfaceGapTurn(body, at(0.03, 0.05, 0.04), at(0.13, 0.05, 0.07), createSurfaceGapWorkspace([body]));
        assert.equal(read.change, null);
      });
      assert.ok(reads > 0 && reads < limit, `${reads} of ${limit}`);
      const all = count(n, ({ corners }) => {
        for (let i = 0; i < corners.length; ++i) assert.ok(corners[i]! < Infinity);
      });
      assert.ok(all > limit);
    }
  });
});

describe("boundSurfaceGapTurn beside a straight way", () => {
  it("counts the wall of a valley as early and the floor as late as a place beside the way can reach them", () => {
    const [from, to] = [at(0.3, 0.1, 0.1), at(0.05, 0.1, 0.1)];
    const read = follow(mesh(VALLEY), from, to, 1e-3);
    // Both are as near where x + a = 0.1 + b, and a - b is at most sqrt(2) times that length.
    const [first, last] = [0.8 - Math.SQRT2 * 4e-3, 0.8 + Math.SQRT2 * 4e-3];
    assert.equal(read.change?.type, "jump");
    assert.ok(read.alone.to <= first && read.alone.to > first - 3e-4, `${read.alone.to}`);
    const by = read.change.by!;
    assert.ok(by >= last && by < last + 3e-4, `${by}`);
    near(read.alone.turn, 0);
    near(read.turn, degrees(90));
    near(read.least, 0.049);
    near(read.most, 0.101);
    assert.equal(read.ground, read.turn);
    assert.deepEqual(follow(mesh(VALLEY), from, to, 0), follow(mesh(VALLEY), from, to));
  });

  it("counts a corner that only a place beside the way can reach", () => {
    // The apex is 2.999 below and 4 beside the middle of the way, so sqrt(24.994001) away over a floor at 4.999.
    // The place that favours it most goes along the difference (0, -2, -4) of both vectors, by about 0.447 mm.
    const spike: Triangle = [at(0, 2, 4), at(0, 3, 9), at(1, 3, 9)];
    const source = mesh([...level(-20, 20, -15, 25), spike]);
    const pass = (beside: number): ISurfaceGapTurn => follow(source, at(-1, 4.999, 0), at(1, 4.999, 0), beside);
    for (const beside of [0, 4e-4]) {
      const missed = pass(beside);
      assert.equal(missed.change, null);
      near(missed.turn, 0);
    }
    const met = pass(5e-4);
    assert.deepEqual(met.change, { type: "jump", by: null });
    assert.ok(met.alone.to > 0.48 && met.alone.to < 0.5);
    near(met.alone.turn, 0);
    const lean = Math.acos(2.999 / Math.sqrt(24.994001));
    assert.ok(met.turn >= lean && met.turn < lean + 2e-4, `${met.turn}`);
  });

  it("adds what a place beside the way turns the normal of an edge by", () => {
    const step = mesh([...level(-1, 0), ...quad(at(0, 0, -1), at(0, 0, 1), at(0, -1, 1), at(0, -1, -1))]);
    const read = follow(step, at(-0.1, 0.1, 0.2), at(0.1, 0.1, 0.2), 1e-3);
    near(read.turn, degrees(45) + Math.asin(1e-3 / Math.sqrt(0.02)));
    // A place 1 mm ahead leaves the face at the share 0.495, and one 1 mm behind at 0.505.
    assert.ok(read.alone.to <= 0.495 && read.alone.to > 0.48, `${read.alone.to}`);
    near(read.change!.by, 0.505);
  });

  it("gives no turn over level triangles away from their corners", () => {
    const read = follow(mesh(field(10, 0.2)), at(-0.43, 0.1, 0.25), at(0.51, 0.1, 0.33), 1e-3);
    assert.equal(read.change, null);
    assert.deepEqual([read.alone.from, read.alone.to], [0, 1]);
    near(read.turn, 0, 1e-9);
    near(read.least, 0.099, 1e-10);
    near(read.most, 0.101, 1e-10);
  });

  it("proves no direction where a place beside the way can touch the surface", () => {
    const pass = (beside: number): ISurfaceGapTurn => follow(mesh(level(-1, 1)), at(0.1, 0.005, 0.5), at(0.3, 0.005, 0.5), beside);
    const clear = pass(0.004);
    assert.equal(clear.change, null);
    near(clear.turn, 0);
    near(clear.least, 0.001, 1e-9);
    for (const beside of [0.005, 0.006]) {
      const met = pass(beside);
      assert.deepEqual(met.change, { type: "surface", by: null });
      near(AutoMovieGeometryVector3.distance(met.normal!, at(0, 1, 0)), 0, 1e-9);
      assert.deepEqual([met.alone.to, met.turn, met.ground], [0, Math.PI, null]);
      near(met.least, 0, 1e-9);
      near(met.most, 0.005 + beside, 1e-9);
    }
  });

  it("proves nothing but the normal of the begin where nothing bounds the way", () => {
    for (const source of [mesh(VALLEY), { ...base, kind: "sphere", radius: 0.05 } as const]) {
      const { normal, ...read } = follow(source, at(0.3, 0.1, 0), at(0.2, 0.1, 0), Infinity);
      assert.deepEqual(normal, follow(source, at(0.3, 0.1, 0), at(0.2, 0.1, 0)).normal);
      assert.deepEqual(read, {
        turn: Math.PI, ground: null, alone: { from: 0, to: 0, turn: Math.PI }, change: { type: "open", by: null }, least: 0, most: Infinity,
      });
    }
  });

  it("holds against all triangles at random places beside random ways over bumps", () => {
    const { float } = createRandom("00000000000000b3");
    const bumps = field(6, 0.5, (i, j) => 0.3 * float(7 * i + j));
    const body = prepare(mesh(bumps));
    const work = createSurfaceGapWorkspace([body]);
    let draws = 100;
    const draw = (): number => float(draws++);
    const spot = (): IAutoMovieVector3 => at(2 * draw() - 1, 2 * draw() - 1, 2 * draw() - 1);
    for (let round = 0; round < 12; ++round) {
      const place = (): IAutoMovieVector3 => at(2 * draw() - 1, 0.45 + 0.3 * draw(), 2 * draw() - 1);
      const [from, to] = [place(), place()];
      for (const beside of [1e-3, 0.03]) {
        const read = boundSurfaceGapTurn(body, from, to, work, beside);
        for (let i = 0; i <= 400; ++i) {
          const share = i / 400;
          const away = spot();
          const centre = AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.scale(from, 1 - share), AutoMovieGeometryVector3.scale(to, share)), AutoMovieGeometryVector3.scale(away, beside / AutoMovieGeometryVector3.length(away)));
          const { vector, distance } = nearestOf(bumps, centre);
          const turned = angle(vector, read.normal!);
          assert.ok(turned <= read.turn + 1e-9, `${turned} at ${share} is above ${read.turn}`);
          assert.ok(read.least <= distance + 1e-12 && distance <= read.most + 1e-12);
          if (share >= read.alone.from && share <= read.alone.to) assert.ok(turned <= read.alone.turn + 1e-9);
        }
      }
    }
  });
});

describe("boundSurfaceGapTurn of a ground beside its triangles", () => {
  it("holds against the nearest place of a height grid and stays near its climb", () => {
    // One cell with the height 0.04 x z, which lies up to 0.01 beside its two triangles.
    const samples = [0, 0, 0, 0.04];
    const [from, to] = [at(0.4, 0.13, 0.5), at(0.6, 0.13, 0.5)];
    const read = follow(terrain(2, 2, samples), from, to);
    for (let i = 0; i <= 20; ++i) {
      const centre = AutoMovieGeometryVector3.add(from, AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(to, from), i / 20));
      assert.ok(angle(nearestOnGrid(2, 2, samples, centre), read.normal!) <= read.ground!);
    }
    // Both triangles climb by 0.04 along another axis, and the grid by at most that much off each.
    assert.ok(read.ground! < 0.11, `${read.ground}`);
    // The distance alone gives far more.
    assert.ok(2 * Math.asin(Math.sqrt(0.01 / 0.11)) > 0.6);
  });

  it("holds against random height grids, also beside the way", () => {
    const { float } = createRandom("00000000000000c5");
    let draws = 0;
    const draw = (): number => float(draws++);
    for (let round = 0; round < 6; ++round) {
      const samples = Array.from({ length: 36 }, () => 0.15 * draw());
      const place = (): IAutoMovieVector3 => at(2 + draw(), 0.8 + 0.2 * draw(), 2 + draw());
      const [from, to] = [place(), place()];
      const beside = round % 2 === 0 ? 0 : 0.02;
      const read = follow(terrain(6, 6, samples), from, to, beside);
      assert.ok(read.ground !== null && read.ground < 1, `${read.ground}`);
      for (let i = 0; i <= 10; ++i) {
        const away = at(2 * draw() - 1, 2 * draw() - 1, 2 * draw() - 1);
        const centre = AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.scale(from, 1 - i / 10), AutoMovieGeometryVector3.scale(to, i / 10)), AutoMovieGeometryVector3.scale(away, beside / AutoMovieGeometryVector3.length(away)));
        const turned = angle(nearestOnGrid(6, 6, samples, centre), read.normal!);
        assert.ok(turned <= read.ground + 1e-6, `${turned} is above ${read.ground}`);
      }
    }
  });

  it("gives no turn over level cells beside a twisted one, from above, from below and beside a wall", () => {
    const source = terrain(9, 5, PLAIN);
    near(prepare(source).spread, 0.1, 1e-12);
    for (const [from, to, normal] of [
      [at(2.4, 1, 2.5), at(3.6, 1, 2.5), at(0, 1, 0)],
      [at(2.4, -0.5, 2.5), at(3.6, -0.5, 2.5), at(0, -1, 0)],
      [at(8.5, -1, 2.3), at(8.5, -1.2, 2.7), at(1, 0, 0)],
    ] as const) {
      const read = follow(source, from, to);
      near(AutoMovieGeometryVector3.distance(read.normal!, normal), 0, 1e-9);
      near(read.ground, 0, 1e-9);
    }
  });

  it("counts both sides of a rim, between which the ground can turn its edge", () => {
    const read = follow(terrain(9, 5, PLAIN), at(8.3, 0.3, 2.3), at(8.3, 0.3, 2.7));
    near(read.turn, 0);
    near(read.ground, degrees(45), 1e-9);
  });

  it("gives what the distance alone proves where no climb is known", () => {
    // A face without a depth has two sides. Its place is at most 1.1 away and at least 0.9 along the normal.
    const read = follow(terrain(9, 5, PLAIN, 0), at(2.4, 1, 2.5), at(3.6, 1, 2.5));
    near(read.turn, 0);
    near(read.ground, Math.acos(0.9 / 1.1), 1e-9);
  });

  it("tells that nothing is known where the centre comes as near as the ground lies beside its triangles", () => {
    for (const depth of [undefined, 0]) {
      const source = terrain(9, 5, PLAIN, depth);
      const pass = (height: number, beside?: number): number | null =>
        follow(source, at(2.4, height, 2.5), at(3.6, height, 2.5), beside).ground;
      assert.equal(pass(0.09), null);
      assert.equal(pass(0.1), null);
      assert.ok(pass(0.11)! < Math.PI);
      assert.ok(pass(0.11, 0.005)! < Math.PI);
      assert.equal(pass(0.11, 0.01), null);
    }
  });
});

describe("boundSurfaceGapTurn over convex parts", () => {
  const ball = (radius: number): IAutoMovieRigSolid => ({ ...base, kind: "sphere", radius });

  it("bounds the turn around a ball by the way over the distance of its centre", () => {
    const read = follow(ball(0.5), at(0, 1, 0), at(0.1, 1, 0));
    near(AutoMovieGeometryVector3.distance(read.normal!, at(0, 1, 0)), 0, 1e-12);
    assert.ok(read.turn >= Math.atan(0.1) && read.turn < 0.106, `${read.turn}`);
    assert.equal(read.change, null);
    assert.equal(read.alone.to, 1);
    assert.ok(read.least <= 0.5 && read.least > 0.45);
    assert.ok(read.most >= Math.sqrt(1.01) - 0.5 && read.most < 0.51);
  });

  it("keeps a bound over the edge of a box", () => {
    const box: IAutoMovieRigSolid = { ...base, kind: "box", halfExtents: at(1, 1, 1) };
    const read = follow(box, at(0.98, 1.1, 0.2), at(1.03, 1.1, 0.2));
    near(AutoMovieGeometryVector3.distance(read.normal!, at(0, 1, 0)), 0, 1e-6);
    assert.ok(read.turn >= Math.atan(0.3) && read.turn < 0.7, `${read.turn}`);
    assert.equal(read.change, null);
    assert.ok(read.least > 0 && read.least <= 0.1 && read.most >= Math.sqrt(0.0109));
  });

  it("ends before a second part can be as near", () => {
    const two: ISurfaceGapPoints = { kind: "points", parts: [[at(0, 0, 0)], [at(1, 0, 0)]], radius: 0.1, disc: null };
    const read = follow(two, at(0.3, 1, 0), at(0.7, 1, 0));
    assert.deepEqual(read.change, { type: "jump", by: null });
    // Both balls are as near in the middle. The bound needs no more than half of that share.
    assert.ok(read.alone.to > 0.2 && read.alone.to <= 0.5, `${read.alone.to}`);
    assert.ok(read.alone.turn < read.turn);
    assert.equal(read.turn, Math.PI);
    assert.equal(follow(two, at(0.1, 1, 0), at(0.2, 1, 0)).change, null);
  });

  it("holds for each place beside the way, up to one that can touch", () => {
    const pass = (beside: number): ISurfaceGapTurn => follow(ball(0.5), at(0, 1, 0), at(0.1, 1, 0), beside);
    const read = pass(0.01);
    // The end and the tangent from the middle of the ball to all places 0.01 around it.
    const turned = Math.atan(0.1) + Math.asin(0.01 / Math.sqrt(1.01));
    assert.ok(read.turn >= turned && read.turn < 0.13, `${read.turn}`);
    assert.equal(read.ground, read.turn);
    assert.ok(read.least <= 0.49 && read.least > 0.44);
    assert.ok(read.most >= Math.sqrt(1.01) - 0.49 && read.most < 0.52);
    assert.equal(read.change, null);

    assert.equal(pass(0.4).change, null);
    const met = pass(0.6);
    assert.deepEqual(met.change, { type: "surface", by: null });
    near(AutoMovieGeometryVector3.distance(met.normal!, at(0, 1, 0)), 0, 1e-12);
    assert.deepEqual([met.turn, met.least, met.ground], [Math.PI, 0, null]);
    assert.ok(met.most >= Math.sqrt(1.01) + 0.1);
  });

  it("ends earlier before a second part when the way may lie beside", () => {
    const two: ISurfaceGapPoints = { kind: "points", parts: [[at(0, 0, 0)], [at(1, 0, 0)]], radius: 0.1, disc: null };
    const pass = (beside: number): ISurfaceGapTurn => follow(two, at(0.3, 1, 0), at(0.7, 1, 0), beside);
    const read = pass(0.05);
    // Places 0.05 to the second part are as near to it from x = 0.45 on, at the share 0.375.
    assert.ok(read.alone.to > 0 && read.alone.to <= 0.375, `${read.alone.to}`);
    assert.ok(read.alone.to < pass(0).alone.to);
    assert.deepEqual(read.change, { type: "jump", by: null });
  });

  it("proves no direction from inside", () => {
    const read = follow(ball(0.5), at(0, 0.2, 0), at(0, 2, 0));
    assert.equal(read.normal, null);
    assert.deepEqual(read.change, { type: "surface", by: null });
    assert.deepEqual([read.turn, read.least], [Math.PI, 0]);
    assert.ok(read.most >= 1.5);
  });
});

/** The vector from the nearest place of the face of a height grid, from a search that closes in on the best knot of a net. */
function nearestOnGrid(columns: number, rows: number, samples: readonly number[], point: IAutoMovieVector3): IAutoMovieVector3 {
  const height = (x: number, z: number): number => {
    const [i, j] = [Math.min(columns - 2, Math.floor(x)), Math.min(rows - 2, Math.floor(z))];
    const [u, v] = [x - i, z - j];
    const stored = (di: number, dj: number): number => samples[(j + dj) * columns + i + di]!;
    return (1 - v) * ((1 - u) * stored(0, 0) + u * stored(1, 0)) + v * ((1 - u) * stored(0, 1) + u * stored(1, 1));
  };
  let best = { vector: at(0, 0, 0), distance: Infinity, x: point.x, z: point.z };
  for (let [reach, round] = [1.2, 0]; round < 12; ++round, reach /= round === 1 ? 20 : 5) {
    const { x: middleX, z: middleZ } = best;
    for (let i = -30; i <= 30; ++i)
      for (let j = -30; j <= 30; ++j) {
        const x = Math.max(0, Math.min(columns - 1, middleX + (i / 30) * reach));
        const z = Math.max(0, Math.min(rows - 1, middleZ + (j / 30) * reach));
        const vector = AutoMovieGeometryVector3.subtract(point, at(x, height(x, z), z));
        const distance = AutoMovieGeometryVector3.length(vector);
        if (distance < best.distance) best = { vector, distance, x, z };
      }
  }
  return best.vector;
}

/** The nearest place of all triangles, each solved by itself over its face, its sides and its corners. */
function nearestOf(triangles: readonly Triangle[], point: IAutoMovieVector3): { readonly vector: IAutoMovieVector3; readonly distance: number; readonly feature: string } {
  let best = { vector: at(0, 0, 0), distance: Infinity, feature: "" };
  const offer = (foot: IAutoMovieVector3, corners: readonly IAutoMovieVector3[]): void => {
    const vector = AutoMovieGeometryVector3.subtract(point, foot);
    const distance = AutoMovieGeometryVector3.length(vector);
    // A side that two triangles share gives the same place twice up to rounding.
    if (distance < best.distance - 1e-13)
      best = { vector, distance, feature: corners.map(({ x, y, z }) => `${x} ${y} ${z}`).sort().join() };
  };
  for (const corners of triangles) {
    const [a, b, c] = corners;
    const normal = AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(b, a), AutoMovieGeometryVector3.subtract(c, a));
    const foot = AutoMovieGeometryVector3.subtract(point, AutoMovieGeometryVector3.scale(normal, AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(point, a), normal) / AutoMovieGeometryVector3.dot(normal, normal)));
    const sides = [[a, b], [b, c], [c, a]] as const;
    if (sides.every(([from, to]) => AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(to, from), AutoMovieGeometryVector3.subtract(foot, from)), normal) > 0)) offer(foot, corners);
    for (const [from, to] of sides) {
      const side = AutoMovieGeometryVector3.subtract(to, from);
      const share = AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(point, from), side) / AutoMovieGeometryVector3.dot(side, side);
      if (share > 0 && share < 1) offer(AutoMovieGeometryVector3.add(from, AutoMovieGeometryVector3.scale(side, share)), [from, to]);
      offer(from, [from]);
    }
  }
  return best;
}
