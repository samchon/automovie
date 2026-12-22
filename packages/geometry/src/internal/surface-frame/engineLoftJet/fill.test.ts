
import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieGeometrySplineCurve } from "../../../geometry/curve/AutoMovieGeometrySplineCurve";
import type { IStation } from "./IStation";
import { fill } from "./fill";

const N: number = 8;
// Weights [1, 0, 0, 0, 0, 0] read the lower end and [0, 0, 0, 0, 0, 1] the upper.
const LOWER: number[] = [1, 0, 0, 0, 0, 0];
const UPPER: number[] = [0, 0, 0, 0, 0, 1];
const values = (offset: number, count: number): number[] => Array.from({ length: count }, (_: unknown, k: number): number => offset + k);

const station = (): IStation => ({
  controls: {
    a: { value: values(100, 2 * N), slope: new Array<number>(2 * N).fill(0) },
    b: { value: values(200, 2 * N), slope: new Array<number>(2 * N).fill(0) },
    weights: [LOWER, UPPER, LOWER],
    c: [new Array<number>(2 * N), new Array<number>(2 * N), new Array<number>(2 * N)],
  },
  native: null,
  f: [],
  filled: new Uint8Array(N),
});

void test("fills the four spline controls around the phase, in both blocks", (): void => {
  const s: IStation = station();
  fill(s, N, 0);
  assert.deepEqual([...s.filled!], [1, 1, 1, 0, 0, 0, 0, 1]);
  assert.equal(s.controls!.c[0]![1], 101);
  assert.equal(s.controls!.c[0]![N + 1], 101 + N);
  assert.equal(s.controls!.c[1]![7], 207);
  assert.equal(s.controls!.c[0]![4], undefined);
});

void test("keeps a control already filled", (): void => {
  const s: IStation = station();
  s.filled![0] = 1;
  s.controls!.c[0]![0] = -1;
  fill(s, N, 0);
  assert.equal(s.controls!.c[0]![0], -1);
});

void test("sparse support and both spline readers choose the same cell just below a knot", () => {
  // A phase translated by one turn rounds onto the following cell here.
  // A fresh station leaves every control outside the four-point stencil absent.
  for (const turns of [0.5 - Number.EPSILON / 4, 1 - Number.EPSILON / 2]) {
    const phase = turns * (2 * Math.PI);
    const s = station();
    fill(s, N, phase);
    assert.equal(s.filled!.reduce((sum, used) => sum + used, 0), 4);
    const sparse = s.controls!.c[0]!;
    const full = values(100, 2 * N);
    for (const read of [AutoMovieGeometrySplineCurve.evaluate, AutoMovieGeometrySplineCurve.jet])
      assert.deepEqual(read(sparse, N, phase), read(full, N, phase));
  }
});

void test("fills the lift rows with the same value in both blocks", (): void => {
  const s: IStation = station();
  s.lift = {
    a: { value: values(10, N), slope: new Array<number>(N).fill(0) },
    b: { value: values(20, N), slope: new Array<number>(N).fill(0) },
    weights: [LOWER, UPPER, LOWER],
    c: [new Array<number>(2 * N), new Array<number>(2 * N), new Array<number>(2 * N)],
    directions: [],
  };
  // Phase 3pi/2 lies in span 6 of 8, so controls 5, 6, 7 and 0 fill.
  fill(s, N, 1.5 * Math.PI);
  assert.deepEqual([...s.filled!], [1, 0, 0, 0, 0, 1, 1, 1]);
  assert.equal(s.lift.c[0]![5], 15);
  assert.equal(s.lift.c[0]![N + 5], 15);
  assert.equal(s.lift.c[1]![6], 26);
});

void test("does nothing on an eager or native station", (): void => {
  const eager: IStation = station();
  delete eager.filled;
  fill(eager, N, 0);
  assert.equal(eager.controls!.c[0]![0], undefined);
  const native: IStation = { controls: null, native: null, f: [], filled: new Uint8Array(N) };
  fill(native, N, 0);
  assert.deepEqual([...native.filled!], new Array<number>(N).fill(0));
});
