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

test("the skin round a lid follows its own two edges and nothing that was laid before", (): void => {
  // Vertex 0 lies on the lid, vertex 1 on the free skin and vertex 2 on the skin that stays.
  const [INNER, FREE, OUTER]: AutoMovieVector3Tuple[] = [[0.012, 0.002, 0], [0.013, 0.004, 0], [0.014, 0.006, 0]];
  const positions: number[] = [...INNER!, ...FREE!, ...OUTER!];
  const side: IHumanLidRig.ISide = {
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
  // The free vertex takes the mean of its two neighbours.
  const field: AutoMovieGeometryHarmonicFieldOperations.IHarmonicField = {
    vertices: [1],
    row: Int32Array.from([-1, 0, -1]),
    boundary: {
      row: Int32Array.from([0, 0]),
      vertex: Int32Array.from([0, 2]),
      weight: Float64Array.from([1, 1]),
    },
    unanchored: [],
    solve: (load: Float64Array): Float64Array => load.map((sum) => sum / 2),
  };
  const prepare = (): Exterior => prepareHumanLidExterior(
    side, positions,
    new Map<number, IHumanLidPoint>([[0, { rest: INNER!, gap: 0.001, turn: [0, 0, 0], lift: 0 }]]),
    new Map<number, IHumanLidPoint>([[1, { rest: FREE!, gap: 0.001, turn: [0, 0, 0], lift: 0 }]]),
    field,
  );
  const carried: Map<number, IHumanLidShift> = new Map();
  /** Place of the free vertex once both edges are where they are given. */
  const lay = (exterior: Exterior, inner: AutoMovieVector3Tuple, outer: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
    const samples: Map<number, IHumanLidSample> = new Map([inner, FREE!, outer].map((point, v) =>
      [v, { posed: [...point], point: [...point], gap: 0.001, upper: 0, lower: 0, conform: 0 }]));
    exterior.project(samples, side.radius, carried);
    return [...samples.get(1)!.point];
  };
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
