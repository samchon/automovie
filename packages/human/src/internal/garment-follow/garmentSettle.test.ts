import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IGarmentSheet } from "./IGarmentSheet";
import type { IGarmentTouch } from "./IGarmentTouch";
import { prepareGarmentSettle } from "./prepareGarmentSettle";
import { prepareGarmentSheet } from "./prepareGarmentSheet";
import { prepareGarmentTouch } from "./prepareGarmentTouch";

/** A grid of `side * side` unit steps in the plane `Z = height`, outward along `+Z`. */
function grid(side: number, step: number, height: (x: number, y: number) => number): { positions: Float64Array; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let j: number = 0; j <= side; ++j)
    for (let i: number = 0; i <= side; ++i) {
      const [x, y] = [step * (i - side / 2), step * (j - side / 2)];
      positions.push(x, y, height(x, y));
    }
  for (let j: number = 0; j < side; ++j)
    for (let i: number = 0; i < side; ++i) {
      const a: number = j * (side + 1) + i;
      indices.push(a, a + 1, a + side + 2, a, a + side + 2, a + side + 1);
    }
  return { positions: Float64Array.from(positions), indices };
}

const skin = grid(40, 0.01, () => 0);
const cloth = grid(8, 0.02, () => 0.003);

function touchOf({ positions, indices }: { positions: Float64Array; indices: number[] }): IGarmentTouch {
  return prepareGarmentTouch(prepareGarmentSheet(indices, positions.length / 3), positions);
}

function longest(from: Float64Array, to: Float64Array, indices: readonly number[]): number {
  const length = (p: Float64Array, a: number, b: number): number =>
    Math.hypot(...[0, 1, 2].map((axis) => p[3 * a + axis]! - p[3 * b + axis]!));
  return Math.max(...indices.map((a, i) => {
    const b: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    return length(to, a, b) / length(from, a, b);
  }));
}

describe("garment sheet", () => {
  it("joins the faces round a row, marks the free edge and leaves out a face with a repeated row", () => {
    const sheet: IGarmentSheet = prepareGarmentSheet([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 1, 1, 2], 5);
    assert.equal(sheet.indices.length, 12);
    const round = (row: number): number[] => [...sheet.faces.slice(sheet.starts[row], sheet.starts[row + 1])];
    assert.deepEqual(round(0), [0, 1, 2, 3]);
    assert.deepEqual(round(3), [1, 2]);
    assert.deepEqual([...sheet.rim], [0, 1, 1, 1, 1]);
  });
});

describe("garment touch", () => {
  it("signs the distance by the side of the surface and names the place below", () => {
    const touch = touchOf(skin);
    const place = new Float64Array(6);
    const own = touch.own(0.012, 0.003, 0.02);
    assert.ok(Math.abs(touch.near(own, 0.034, 0.003, 0.02, place) - 0.02) < 1e-12);
    assert.deepEqual([...place].map((value) => Math.round(1e6 * value) / 1e6), [0.034, 0.003, 0, 0, 0, 1]);
    assert.ok(Math.abs(touch.near(own, 0.012, 0.003, -0.01, place) + 0.01) < 1e-12);
  });

  it("bears nothing past a free edge and reads nothing beyond its reach", () => {
    const touch = touchOf(skin);
    const place = new Float64Array(6);
    assert.equal(touch.near(touch.own(0.19, 0, 0.01), 0.25, 0, 0.01, place), Infinity);
    assert.equal(touch.any(0, 0, 0.05, 0.03, place), Infinity);
    assert.ok(Math.abs(touch.any(0, 0, 0.02, 0.03, place) - 0.02) < 1e-12);
  });

  it("keeps to the skin that hangs together with its own face, where another limb lies nearer", () => {
    // Two walls that face each other over 10 mm and join in a floor 60 mm below.
    const rows: number[] = [];
    for (const [x, z] of [[-0.005, 0.06], [-0.005, 0.04], [-0.005, 0.02], [-0.005, 0], [0.005, 0], [0.005, 0.02], [0.005, 0.04], [0.005, 0.06]] as const)
      rows.push(x, 0, z, x, 0.05, z);
    const indices: number[] = [];
    for (let i: number = 0; i < 14; i += 2) indices.push(i, i + 2, i + 3, i, i + 3, i + 1);
    const pit = { positions: Float64Array.from(rows), indices };
    const touch = touchOf(pit);
    const place = new Float64Array(6);
    const own = touch.own(-0.004, 0.025, 0.045);
    assert.ok(Math.abs(Math.abs(touch.near(own, 0.003, 0.025, 0.045, place)) - 0.008) < 1e-12);
    assert.ok(Math.abs(place[0]! + 0.005) < 1e-12);
    assert.ok(Math.abs(Math.abs(touch.any(0.003, 0.025, 0.045, 0.03, place)) - 0.002) < 1e-12);
    assert.ok(Math.abs(place[0]! - 0.005) < 1e-12);
  });
});

describe("garment settle", () => {
  const settle = prepareGarmentSettle({
    chart: cloth.positions, indices: cloth.indices, ties: [],
    under: [{ touch: touchOf(skin), gap: 0.001, solid: true }],
  });

  it("leaves a cloth at rest where it was worn, also where that is closer than its gap", () => {
    for (const height of [0.003, 0.0004]) {
      const { positions: chart, indices } = grid(8, 0.02, () => height);
      const positions = chart.slice();
      prepareGarmentSettle({ chart, indices, ties: [], under: [{ touch: touchOf(skin), gap: 0.001, solid: true }] })(positions);
      for (const [i, value] of positions.entries()) assert.ok(Math.abs(value - chart[i]!) < 1e-12);
    }
  });

  it("brings stretched edges back towards their length", () => {
    const positions = cloth.positions.map((value, i) => i % 3 === 2 ? value : 1.3 * value);
    settle(positions);
    assert.ok(longest(cloth.positions, positions, cloth.indices) < 1.01);
  });

  it("depends on no pose before it", () => {
    const stretched = cloth.positions.map((value, i) => i % 3 === 0 ? 1.3 * value : value);
    const [first, second] = [stretched.slice(), stretched.slice()];
    settle(first);
    settle(cloth.positions.map((value) => 1.1 * value));
    settle(second);
    assert.deepEqual(second, first);
  });

  it("lies clear of a hump between its points", () => {
    const touch = touchOf(skin);
    const close = grid(8, 0.02, () => 0.0004);
    const run = prepareGarmentSettle({
      chart: close.positions, indices: close.indices, ties: [], under: [{ touch, gap: 0.001, solid: true }],
    });
    const hump = (x: number, y: number): number => 0.02 * Math.exp(-(x * x + y * y) / 0.001);
    const posed = grid(40, 0.01, hump);
    touch.pose(posed.positions);
    const positions = close.positions.slice();
    run(positions);
    const place = new Float64Array(6);
    let least: number = Infinity;
    for (let i: number = 0; i < close.indices.length; i += 3) {
      const at = [0, 1, 2].map((axis) => [0, 1, 2].reduce((sum, k) => sum + positions[3 * close.indices[i + k]! + axis]! / 3, 0));
      least = Math.min(least, touch.any(at[0]!, at[1]!, at[2]!, 1, place));
    }
    assert.ok(least > 0.0002, `${least}`);
  });

  it("rests on the garment below, and holds what a button ties", () => {
    const lower = grid(10, 0.02, () => 0.002);
    const [body, layer] = [touchOf(skin), touchOf(lower)];
    const last: number = cloth.positions.length / 3 - 1;
    const run = prepareGarmentSettle({
      chart: cloth.positions, indices: cloth.indices, ties: [[0, last]],
      under: [{ touch: body, gap: 0.0005, solid: true }, { touch: layer, gap: 0.0005, solid: false }],
    });
    layer.pose(grid(10, 0.02, () => 0.01).positions);
    const positions = cloth.positions.slice();
    run(positions);
    for (let i: number = 2; i < positions.length; i += 3) if (positions[i]! < 0.0109) assert.fail(`${positions[i]}`);
    const apart = cloth.positions.map((value, i) => i % 3 === 2 ? value : 1.2 * value);
    run(apart);
    const span = (p: Float64Array): number => Math.hypot(p[0]! - p[3 * last]!, p[1]! - p[3 * last + 1]!);
    assert.ok(span(apart) < 1.01 * span(cloth.positions));
  });

  it("leaves another limb that comes to it", () => {
    // A second sheet of the same body, far away at rest, comes down on the cloth from above.
    const far = grid(4, 0.05, () => 1);
    const count: number = skin.positions.length / 3;
    const pair = {
      positions: Float64Array.from([...skin.positions, ...far.positions]),
      indices: [...skin.indices, ...far.indices.map((_, i) => count + far.indices[i - i % 3 + [0, 2, 1][i % 3]!]!)],
    };
    const touch = touchOf(pair);
    const high = grid(8, 0.02, () => 0.01);
    const run = prepareGarmentSettle({
      chart: high.positions, indices: high.indices, ties: [], under: [{ touch, gap: 0.001, solid: true }],
    });
    touch.pose(pair.positions.map((value, i) => i >= 3 * count && i % 3 === 2 ? 0.009 : value));
    const positions = high.positions.slice();
    run(positions);
    const middle: number = 3 * (positions.length / 6 - 0.5) + 2;
    assert.ok(positions[middle]! < 0.0085, `${positions[middle]}`);
  });
});
