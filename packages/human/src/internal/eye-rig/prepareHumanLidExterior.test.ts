import type { AutoMovieGeometryHarmonicFieldOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLidPoint } from "./IHumanLidPoint";
import type { IHumanLidRig } from "./IHumanLidRig";
import type { IHumanLidSample } from "./IHumanLidSample";
import type { IHumanLidShift } from "./IHumanLidShift";
import { prepareHumanLidExterior } from "./prepareHumanLidExterior";

type Exterior = ReturnType<typeof prepareHumanLidExterior>;

// Vertex 0 lies on the lid, vertex 1 on the free skin and vertex 2 on the skin that stays.
const [INNER, FREE, OUTER]: AutoMovieVector3Tuple[] = [[0.012, 0.002, 0], [0.013, 0.004, 0], [0.014, 0.006, 0]];
const SIDE: IHumanLidRig.ISide = {
  eye: "rightEye",
  upper: "rightUpperLid",
  lower: "rightLowerLid",
  centre: [0, 0, 0],
  radius: (): number => 0.012,
  equator: 0.012,
  marginGap: 0.001,
  margins: undefined,
  contact: 30,
  vertices: [0, 1, 2],
  gaps: new Float64Array([0.001, 0.001, 0.001]),
};

/** The three vertices, whose free one takes the mean of its two neighbours, told of each solve of a motion. */
function prepare(
  told: () => void = (): void => undefined,
  inner: AutoMovieVector3Tuple = INNER!,
): Exterior {
  // Each answer lies in the same buffer, as a field may give it.
  const answer: Float64Array = new Float64Array(4);
  const field: AutoMovieGeometryHarmonicFieldOperations.IHarmonicField = {
    vertices: [1],
    row: Int32Array.from([-1, 0, -1]),
    boundary: {
      row: Int32Array.from([0, 0]),
      vertex: Int32Array.from([0, 2]),
      weight: Float64Array.from([1, 1]),
    },
    unanchored: [],
    solve: (load: Float64Array, channels: number): Float64Array => {
      if (channels === 1) return load.map((sum) => sum / 2);
      told();
      load.forEach((sum, k): void => {
        answer[k] = sum / 2;
      });
      return answer;
    },
  };
  return prepareHumanLidExterior(
    SIDE, [...INNER!, ...FREE!, ...OUTER!],
    new Map<number, IHumanLidPoint>([[0, { rest: inner, gap: 0.001, turn: [0, 0, 0], lift: 0 }]]),
    new Map<number, IHumanLidPoint>([[1, { rest: FREE!, gap: 0.001, turn: [0, 0, 0], lift: 0 }]]),
    field,
  );
}

/** Place of the free vertex once both edges are where they are given. */
function lay(exterior: Exterior, inner: AutoMovieVector3Tuple, outer: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const carried: Map<number, IHumanLidShift> = new Map();
  const samples: Map<number, IHumanLidSample> = new Map([inner, FREE!, outer].map((point, v) =>
    [v, { posed: [...point], point: [...point], gap: 0.001, upper: 0, lower: 0, conform: 0 }]));
  exterior.project(samples, SIDE.radius, carried);
  return [...samples.get(1)!.point];
}

test.each([8, 16])("rests each border length once across %i pose changes", (count): void => {
  let reads = 0;
  const rest = new Proxy(INNER!, {
    get(target, key) {
      if (key === "0" || key === "1" || key === "2") ++reads;
      return Reflect.get(target, key);
    },
  });
  const exterior = prepare(() => {}, rest);
  for (let j = 0; j < count; ++j) {
    const start: AutoMovieVector3Tuple = [0.012, j % 2 ? 0.004 : -0.001, 0];
    const end: AutoMovieVector3Tuple = [0.014, j % 3 ? 0.006 : 0.007, 0];
    assert.deepEqual(lay(exterior, start, end), lay(prepare(), start, end));
  }
  // Three components for the resting norm, then six for each cross
  // product and three for its dot product. The norm stays constant.
  assert.ok(reads <= 3 + 9 * count, JSON.stringify({ count, reads }));
});

test("an edge that did not move is not solved again, and any change of it is", (): void => {
  let solves: number = 0;
  const exterior: Exterior = prepare((): void => {
    ++solves;
  });
  const [low, high]: AutoMovieVector3Tuple[] = [[0.012, -0.001, 0], [0.014, 0.007, 0]];
  // At rest both edges ask for the same, and one solve answers both.
  const rows: readonly (readonly [inner: AutoMovieVector3Tuple, outer: AutoMovieVector3Tuple, solves: number])[] = [
    [INNER!, OUTER!, 1], [INNER!, OUTER!, 1], [low!, OUTER!, 2], [low!, high!, 3], [low!, high!, 3],
  ];
  for (const [inner, outer, asked] of rows) {
    const drawn: AutoMovieVector3Tuple = lay(exterior, inner, outer);
    assert.equal(solves, asked);
    lay(prepare(), inner, outer).forEach((one, k): void => assert.ok(Object.is(drawn[k], one)));
  }

  const extend = (y: number): AutoMovieVector3Tuple => exterior.extend(new Map([[2, [0, y, 0]]])).get(1)!;
  const still: AutoMovieVector3Tuple = extend(0);
  assert.equal(solves, 4);
  extend(0).forEach((one, k): void => assert.ok(Object.is(still[k], one)));
  assert.equal(solves, 4);
  assert.ok(!Object.is(extend(0.0005)[1], still[1]));
  assert.equal(solves, 5);

  // The least change of one component counts.
  lay(exterior, low!, [high![0], high![1], -1e-18]);
  assert.equal(solves, 6);

  // The answer that both edges shared stays as it is when one of them moves on.
  lay(exterior, INNER!, OUTER!);
  const before: number = solves;
  const moved: AutoMovieVector3Tuple = lay(exterior, INNER!, [0.014, 0.009, 0]);
  assert.equal(solves, before + 1);
  lay(prepare(), INNER!, [0.014, 0.009, 0]).forEach((one, k): void => assert.ok(Object.is(moved[k], one)));
});

test("the skin round a lid follows its own two edges and nothing that was laid before", (): void => {
  const far = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number => Math.max(...a.map((one, k) => Math.abs(one - b[k]!)));

  const exterior: Exterior = prepare();
  const poses: readonly (readonly [inner: AutoMovieVector3Tuple, outer: AutoMovieVector3Tuple])[] = [
    [INNER!, OUTER!], [[0.012, -0.001, 0], OUTER!], [INNER!, [0.014, 0.009, 0]], [[0.012, -0.001, 0], [0.014, 0.009, 0]], [INNER!, OUTER!],
  ];
  const laid: AutoMovieVector3Tuple[] = poses.map(([inner, outer]) => lay(exterior, inner, outer));
  assert.deepEqual(laid, poses.map(([inner, outer]) => lay(prepare(), inner, outer)));
  // At rest it stays. Each edge moves it, and in its own direction.
  assert.ok(far(laid[0]!, FREE!) < 1e-15);
  assert.ok(laid[1]![1] < FREE![1] - 1e-4);
  assert.ok(laid[2]![1] > FREE![1] + 1e-4);
  assert.ok(laid[3]![1] > laid[1]![1] && laid[3]![1] < laid[2]![1]);

  const extend = (own: Exterior, y: number): AutoMovieVector3Tuple => own.extend(new Map([[2, [0, y, 0]]])).get(1)!;
  assert.deepEqual([0.0005, 0].map((y) => extend(exterior, y)), [0.0005, 0].map((y) => extend(prepare(), y)));
  assert.ok(far(extend(exterior, 0), [0, 0, 0]) < 1e-15);
  assert.ok(extend(exterior, 0.0005)[1] > 1e-5);
  assert.equal(exterior.extend(new Map()).size, 0);
});
