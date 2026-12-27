import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanOralAnatomy } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { nclose } from "@automovie/config";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { HUMAN_TEST_FACES } from "../test/skin-rig/HUMAN_TEST_FACES";
import type { IHumanOralTransfer } from "./IHumanOralTransfer";
import { prepareHumanOralTransfer } from "./prepareHumanOralTransfer";

/** The vertices of the patch: two of the attached lining and two of the skin beside them. */
const PATCH: readonly number[] = [0, 1, 2, 3];

/** A patch in the mouth, with triangles half a metre under the chin that it has nothing to do with. */
function create(mouth: IAutoMovieHumanOralAnatomy, distant: number = 0): Parameters<typeof prepareHumanOralTransfer>[0] & {
  positions: number[];
  indices: number[];
  pivot: AutoMovieVector3Tuple;
} {
  const x: number = mouth.jaw[0] / 1000 + 0.040;
  const y: number = (mouth.menton[1] + mouth.subnasale) / 2000;
  const step: number = 0.002;
  const positions: number[] = [x, y, 0, x, y + step, 0, x + step, y, 0, x + step, y + step, 0];
  const indices: number[] = [0, 1, 2, 1, 3, 2];
  for (let t: number = 0; t < distant; ++t) {
    const base: number = positions.length / 3;
    const [left, low] = [x + 0.01 * t, mouth.menton[1] / 1000 - 0.5];
    positions.push(left, low, 0, left + 0.005, low, 0, left, low + 0.005, 0);
    indices.push(base, base + 1, base + 2);
  }
  const count: number = positions.length / 3;
  const attached: Uint8Array = new Uint8Array(count).fill(1, 0, 2);
  return {
    mouth, positions, indices, attached,
    lining: attached.slice(),
    pivot: [mouth.jaw[0] / 1000, mouth.jaw[1] / 1000, 0],
    jawWeights: new Float64Array(count).fill(1, 0, 2),
    opening: new Float64Array(3 * count),
  };
}

function prepare(input: ReturnType<typeof create>): IHumanOralTransfer {
  const transfer: IHumanOralTransfer | null = prepareHumanOralTransfer(input);
  assert.ok(transfer !== null);
  assert.equal(transfer.vertices.length, PATCH.length);
  return transfer;
}

/** What a shift of the attached lining alone leaves of itself. */
function pull(transfer: IHumanOralTransfer, length: number): Float64Array {
  const shift: Float64Array = new Float64Array(length);
  shift[0] = shift[3] = 0.004;
  transfer.apply(shift);
  return shift;
}

describe.each(Object.entries(HUMAN_TEST_FACES))("prepareHumanOralTransfer on a %s face", (_size, { mouth }): void => {
  test("one shift of the whole patch passes unchanged", (): void => {
    const input = create(mouth);
    const shift: Float64Array = new Float64Array(input.positions.length);
    for (const v of PATCH) shift.set([0.002, -0.003, 0.001], 3 * v);
    const expected: Float64Array = shift.slice();
    prepare(input).apply(shift);
    shift.forEach((value, i): void => assert.ok(nclose(value, expected[i]!, 1e-12)));
  });

  test("a turn of the whole patch with the jaw passes unchanged", (): void => {
    const input = create(mouth);
    input.jawWeights.fill(1);
    const [cos, sin] = [AutoMovieGeometryMath.cos(0.2), AutoMovieGeometryMath.sin(0.2)];
    const [px, py]: AutoMovieVector3Tuple = input.pivot;
    const turn = (p: readonly number[], out: number[]): void => {
      const [x, y] = [p[0]! - px, p[1]! - py];
      out[0] = px + cos * x - sin * y;
      out[1] = py + sin * x + cos * y;
      out[2] = p[2]!;
    };
    const shift: Float64Array = new Float64Array(input.positions.length);
    for (const v of PATCH) {
      const point: number[] = input.positions.slice(3 * v, 3 * v + 3);
      const out: number[] = [0, 0, 0];
      turn(point, out);
      shift.set(out.map((value, k) => value - point[k]!), 3 * v);
    }
    const expected: Float64Array = shift.slice();
    prepare(input).apply(shift, turn);
    shift.forEach((value, i): void => assert.ok(nclose(value, expected[i]!, 1e-12)));
  });

  test("the skin beside the attached lining takes a share of its shift and of the jaw", (): void => {
    const input = create(mouth);
    const transfer: IHumanOralTransfer = prepare(input);
    const shift: Float64Array = pull(transfer, input.positions.length);
    for (const v of [0, 1]) assert.equal(shift[3 * v], 0.004);
    for (const v of [2, 3]) assert.ok(shift[3 * v]! > 0 && shift[3 * v]! < 0.004);
    const shares: Map<number, number> = new Map();
    transfer.bind((vertex: number, share: number): void => { shares.set(vertex, share); });
    assert.deepEqual([...shares.keys()].sort((a, b) => a - b), [2, 3]);
    for (const share of shares.values()) assert.ok(share > 0 && share < 1);
  });

  test("neither distant triangles nor a later change of its inputs reach it", (): void => {
    const input = create(mouth);
    const length: number = input.positions.length;
    const transfer: IHumanOralTransfer = prepare(input);
    const expected: Float64Array = pull(transfer, length);
    input.indices.fill(0);
    input.lining.fill(0);
    input.attached.fill(0);
    input.opening.fill(99);
    assert.deepEqual(pull(transfer, length), expected);

    const wide = create(mouth, 80);
    const other: IHumanOralTransfer = prepare(wide);
    assert.deepEqual(other.vertices, transfer.vertices);
    const shift: Float64Array = pull(other, wide.positions.length);
    expected.forEach((value, i): void => assert.ok(nclose(shift[i]!, value, 1e-12)));
  });
});

test("opening and closing use the same material neighbours", (): void => {
  const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace(1);
  const x: number = mouth.vestibule.x / 1000;
  const y: number = mouth.stomion / 1000;
  const h: number = 0.002;
  function transfer(reverse: boolean): Float64Array {
    const positions: number[] = [];
    const moves: number[] = [];
    for (const side of [-1, 1])
      for (const [u, v] of [[0, -h], [0, h], [h, 0]] as const) {
        positions.push(x + u, y + side * (reverse ? h : 0), v);
        moves.push(0, (reverse ? -side : side) * h, 0);
      }
    const opening: Float64Array = Float64Array.from(moves);
    const fit: ReturnType<typeof prepareHumanOralTransfer> = prepareHumanOralTransfer({
      positions, indices: [0, 1, 2, 3, 5, 4], mouth, opening, pivot: [x, y, 0],
      jawWeights: new Float64Array(6), lining: new Uint8Array(6), attached: new Uint8Array(6),
    });
    assert.ok(fit);
    fit.apply(opening, (p: readonly number[], out: number[]): void => {
      for (let a: number = 0; a < 3; ++a) out[a] = p[a]!;
    });
    return opening;
  }
  const forward: Float64Array = transfer(false);
  const backward: Float64Array = transfer(true);
  for (let k: number = 0; k < forward.length; ++k)
    assert.ok(Math.abs(forward[k]! + backward[k]!) < 1e-12);
});
