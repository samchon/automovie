import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISkinSlopeLayout } from "./ISkinSlopeLayout";
import { prepareSkinSlopes } from "./prepareSkinSlopes";

/** Columns 0.25 m apart in X, whose weight goes from one joint to another from 0.25 to 0.75. */
function sheet(): IAutoMovieMesh {
  const columns: number = 6;
  const positions: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  const indices: number[] = [];
  for (let y: number = 0; y < 3; ++y)
    for (let x: number = 0; x < columns; ++x) {
      positions.push(x / 4, y / 4, 0);
      boneIndices.push(0, 1, 0, 0);
      const share: number = Math.min(1, Math.max(0, (x - 1) / 2));
      weights.push(1 - share, share, 0, 0);
      if (x === 0 || y === 0) continue;
      const at: number = y * columns + x;
      indices.push(at - columns - 1, at - columns, at, at - columns - 1, at, at - 1);
    }
  return {
    positions,
    indices,
    normals: positions.map((_: number, i: number): number => (i % 3 === 2 ? 1 : 0)),
    uvs: null,
    skin: { joints: ["a", "b"], boneIndices, weights },
  };
}

/** The slope of each joint at a source vertex. */
function read(
  { ranges }: ISkinSlopeLayout,
  values: Float32Array,
  vertex: number,
): Map<number, number[]> {
  return new Map(
    Array.from({ length: ranges[2 * vertex + 1]! }, (_: unknown, k: number): [number, number[]] => {
      const at: number = 4 * (ranges[2 * vertex]! + k);
      return [values[at + 3]!, [values[at]!, values[at + 1]!, values[at + 2]!]];
    }),
  );
}

function create(layout: ISkinSlopeLayout, positions: ArrayLike<number>): Float32Array {
  const values: Float32Array = new Float32Array(4 * layout.joints.length);
  layout.write(positions, values);
  return values;
}

type Vector = readonly [number, number, number];
const cross = (a: Vector, b: Vector): Vector =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vector, b: Vector): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Degrees between the directions of two vectors. */
const between = (a: Vector, b: Vector): number =>
  (Math.atan2(Math.hypot(...cross(a, b)), dot(a, b)) * 180) / Math.PI;

/**
 * A surface along x whose second joint, at the origin, takes over between `-half` and `half`.
 *
 * `steep` gives the share as a line with a kink at both ends. Otherwise the share is smooth.
 */
function bending(rings: number, around: number, half: number, flat: boolean, steep: boolean) {
  const [length, radius] = [0.12, 0.03];
  const shareAt = (x: number): readonly [number, number] => {
    const at: number = Math.min(1, Math.max(0, (x + half) / (2 * half)));
    if (steep) return [at, at > 0 && at < 1 ? 1 / (2 * half) : 0];
    return [at * at * (3 - 2 * at), (6 * at * (1 - at)) / (2 * half)];
  };
  const positions: number[] = [];
  const normals: number[] = [];
  const weights: number[] = [];
  const indices: number[] = [];
  const columns: number = flat ? around + 1 : around;
  for (let ring: number = 0; ring < rings; ++ring)
    for (let j: number = 0; j < columns; ++j) {
      const x: number = -length + (2 * length * ring) / (rings - 1);
      const angle: number = (2 * Math.PI * j) / around;
      const normal: Vector = flat ? [0, 0, 1] : [0, Math.cos(angle), Math.sin(angle)];
      positions.push(x, ...(flat ? [(j / around - 0.5) * 0.06, 0] : [radius * normal[1], radius * normal[2]]));
      normals.push(...normal);
      const [share] = shareAt(x);
      weights.push(1 - share, share);
      if (ring === 0 || (flat && j === 0)) continue;
      const [b, a]: number[] = [ring * columns + j, ring * columns + ((j + columns - 1) % columns)];
      indices.push(a! - columns, a!, b! - columns, b! - columns, a!, b!);
    }
  const mesh: IAutoMovieMesh = {
    positions, normals, indices, uvs: null,
    skin: {
      joints: ["a", "b"], influences: 2, weights,
      boneIndices: positions.flatMap((_, at) => (at % 3 === 0 ? [0, 1] : [])),
    },
  };
  /**
   * What the blend at a vertex gives with one slope of the second share, for a turn about y: the
   * normal, the least stretch along the surface and half of the way between the two joints' places.
   */
  const poseAt = (vertex: number, slope: Vector, turn: number): { normal: Vector; least: number; reach: number } => {
    const [point, normal] = [positions, normals].map((list) => list.slice(3 * vertex, 3 * vertex + 3) as unknown as Vector) as [Vector, Vector];
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const turned = ([x, y, z]: Vector): Vector => [c * x + s * z, y, c * z - s * x];
    const share: number = weights[2 * vertex + 1]!;
    const way: Vector = turned(point).map((value, k) => value - point[k]!) as unknown as Vector;
    const along: Vector = Math.abs(normal[0]) < 0.5 ? [1, 0, 0] : [0, 1, 0];
    const first: Vector = cross(along, normal);
    const second: Vector = cross(normal, first);
    const [u, v] = [first, second].map((tangent) => {
      const image: Vector = turned(tangent);
      return tangent.map((value, k) => (1 - share) * value + share * image[k]! + dot(slope, tangent) * way[k]!) as unknown as Vector;
    }) as [Vector, Vector];
    // The tangents are unit and square to each other, so their images give the stretch in closed form.
    const [uu, uv, vv] = [dot(u, u), dot(u, v), dot(v, v)];
    return {
      normal: cross(u, v),
      least: Math.sqrt(Math.max(0, (uu + vv - Math.hypot(uu - vv, 2 * uv)) / 2)),
      reach: Math.hypot(...way) / 2,
    };
  };
  return { mesh, shareAt, poseAt, step: (2 * length) / (rings - 1), count: positions.length / 3 };
}

test("the spread of the slopes bounds how far a drawn normal leans from that of any face", (): void => {
  for (const [name, flat, steep] of [["tube", false, false], ["strip", true, true]] as const) {
    const spreads: number[] = [];
    for (const [rings, around] of [[25, 16], [49, 32], [97, 64]] as const) {
      const { mesh, shareAt, poseAt, step, count } = bending(rings, around, 0.03, flat, steep);
      const layout: ISkinSlopeLayout = prepareSkinSlopes(mesh)!;
      const slopes: Float32Array = create(layout, mesh.positions);
      /** The slope of the second share in the faces between a ring and the next one. */
      const sideOf = (x: number, side: number): number =>
        (side * (shareAt(x + side * step)[0] - shareAt(x)[0])) / step;
      // At an open boundary a corner touches one face to one side and two to the other.
      // Interior corners have equal area on each side. Both joints contribute the same error.
      let jump: number = 0;
      for (let ring: number = 1; ring + 1 < rings; ++ring) {
        const x: number = mesh.positions[3 * ring * (count / rings)]!;
        const a = sideOf(x, -1);
        const b = sideOf(x, 1);
        for (const share of flat ? [1 / 3, 1 / 2, 2 / 3] : [1 / 2]) {
          const written = Math.fround((1 - share) * a + share * b);
          jump = Math.max(jump, 2 * Math.abs(a - written), 2 * Math.abs(b - written));
        }
      }
      const spread: number = layout.spread(mesh.positions);
      assert.ok(Math.abs(spread - jump) < 1e-9 * jump, `${name} ${rings}: ${spread} against ${jump}`);
      // For 3t² - 2t³, the largest second difference divided by the step
      // occurs one step inside either end. The strip has a full jump there.
      const h = step / 0.06;
      const exact = steep ? 4 / (3 * 0.06) : (6 * h - 12 * h * h) / 0.06;
      // Both stored slopes round once, with magnitude at most 1.5 / 0.06.
      assert.ok(Math.abs(spread - exact) <= 2 * 25 / 16777216, `${spread} against ${exact}`);
      spreads.push(spread);
      // The same surface at twice the size has half the slopes.
      const large: number = layout.spread(Array.from(mesh.positions, (value) => 2 * value));
      assert.ok(Math.abs(large - spread / 2) < 1e-9 * jump);
      let nearest: number = 0;
      for (const degrees of [10, 45, 90, 150])
        for (let vertex: number = 0; vertex < count; ++vertex) {
          const turn: number = (degrees * Math.PI) / 180;
          const x: number = mesh.positions[3 * vertex]!;
          const own = read(layout, slopes, vertex).get(1);
          if (own === undefined || Math.abs(x) > 0.119) continue;
          const drawn = poseAt(vertex, own as unknown as Vector, turn);
          const sine: number = (spread * drawn.reach) / drawn.least;
          // From here on the bound holds for any two directions.
          if (sine >= 1) continue;
          const bound: number = (Math.asin(sine) * 180) / Math.PI;
          for (const side of [-1, 1]) {
            const lean: number = between(drawn.normal, poseAt(vertex, [sideOf(x, side), 0, 0], turn).normal);
            assert.ok(lean <= bound + 1e-4, `${name} ${rings} at ${x} by ${degrees}: ${lean} above ${bound}`);
            if (bound > 0) nearest = Math.max(nearest, lean / bound);
          }
        }
      // A bound that no face comes near would say little.
      assert.ok(nearest > 0.5, `${name} ${rings}: ${nearest}`);
    }
    // A smooth change of weights parts less in finer faces. A kink keeps its jump.
    const [first, , last] = spreads as [number, number, number];
    if (steep) assert.ok(Math.abs(last - first) < 1e-9 * first);
    else assert.ok(Math.abs(last - (11 / 32) * first) <= 4 * 25 / 16777216, `${last} of ${first}`);
  }
});

describe("prepareSkinSlopes", (): void => {
  test("gives the slope of each weight along the surface, in 1/m", (): void => {
    const mesh: IAutoMovieMesh = sheet();
    const layout: ISkinSlopeLayout = prepareSkinSlopes(mesh)!;
    const slopes: Float32Array = create(layout, mesh.positions);
    // The weight of the second joint rises by one over half a metre.
    const middle: Map<number, number[]> = read(layout, slopes, 6 + 2);
    assert.deepEqual([...middle.keys()].sort(), [0, 1]);
    middle.get(1)!.forEach((x, k): void =>
      assert.ok(Math.abs(x - [2, 0, 0][k]!) < 1e-6));
    middle.get(0)!.forEach((x, k): void =>
      assert.ok(Math.abs(x + [2, 0, 0][k]!) < 1e-6));
    // Where all faces lie in one set of weights nothing is read.
    assert.equal(read(layout, slopes, 6).size, 0);
    assert.equal(read(layout, slopes, 6 + 5).size, 0);
    // At the end of the change half the faces have it.
    assert.ok(Math.abs(read(layout, slopes, 6 + 1).get(1)![0]! - 1) < 1e-6);

    layout.write(Array.from(mesh.positions, (x: number): number => 2 * x), slopes);
    assert.ok(Math.abs(read(layout, slopes, 6 + 2).get(1)![0]! - 1) < 1e-6);
  });

  test("the copies of a texture seam read one slope", (): void => {
    const mesh: IAutoMovieMesh = sheet();
    const whole: ISkinSlopeLayout = prepareSkinSlopes(mesh)!;
    // The second triangle of each cell gets a copy of the middle vertex.
    const middle: number = 6 + 2;
    const copy: number = mesh.positions.length / 3;
    const indices: number[] = Array.from(mesh.indices!, (v: number, i: number): number =>
      v === middle && Math.floor(i / 3) % 2 === 1 ? copy : v);
    const split: IAutoMovieMesh = {
      ...mesh,
      indices,
      positions: [...mesh.positions, 0.5, 0.25, 0],
      normals: [...mesh.normals!, 0, 0, 1],
      skin: {
        ...mesh.skin!,
        boneIndices: [...mesh.skin!.boneIndices, 0, 1, 0, 0],
        weights: [...mesh.skin!.weights, 0.5, 0.5, 0, 0],
      },
    };
    const layout: ISkinSlopeLayout = prepareSkinSlopes(split)!;
    const slopes: Float32Array = create(layout, split.positions);
    const expected: Map<number, number[]> = read(whole, create(whole, mesh.positions), middle);
    for (const vertex of [middle, copy]) {
      const own: Map<number, number[]> = read(layout, slopes, vertex);
      assert.equal(own.size, expected.size);
      for (const [joint, slope] of expected)
        slope.forEach((x, k): void =>
          assert.ok(Math.abs(own.get(joint)![k]! - x) < 1e-6, `vertex ${vertex}`));
    }
  });

  test("a skin of one set of weights has none", (): void => {
    const mesh: IAutoMovieMesh = sheet();
    const weights: number[] = Array.from(mesh.skin!.weights, (_: number, i: number): number => (i % 4 < 2 ? 0.5 : 0));
    assert.equal(prepareSkinSlopes({ ...mesh, skin: { ...mesh.skin!, weights } }), undefined);
    assert.equal(prepareSkinSlopes({ ...mesh, skin: null }), undefined);
  });

  test("equal shares at other scales, in another order and in split slots have none", (): void => {
    const mesh: IAutoMovieMesh = sheet();
    // Three spellings of 0.3 for the first joint and 0.7 for the second.
    const rows: readonly (readonly [joints: number[], weights: number[]])[] = [
      [[0, 1, 0, 0], [0.3, 0.7, 0, 0]],
      [[1, 0, 0, 0], [1.4, 0.6, 0, 0]],
      [[0, 1, 0, 1], [0.1, 0.35, 0.2, 0.35]],
    ];
    const vertices: number[] = Array.from({ length: 18 }, (_, v): number => v);
    const boneIndices: number[] = vertices.flatMap((v): number[] => rows[v % 3]![0]);
    const weights: number[] = vertices.flatMap((v): number[] => rows[v % 3]![1]);
    const prepare = (): ISkinSlopeLayout | undefined =>
      prepareSkinSlopes({ ...mesh, skin: { ...mesh.skin!, boneIndices, weights } });
    assert.equal(prepare(), undefined);
    // A share that is really another one, by far less than any drawn step, counts at its own faces alone.
    weights[4 * 17] = weights[4 * 17]! + 1e-12;
    const { ranges }: ISkinSlopeLayout = prepare()!;
    assert.equal(ranges[2 * 17 + 1], 2);
    assert.equal(ranges[1], 0);
  });
});
