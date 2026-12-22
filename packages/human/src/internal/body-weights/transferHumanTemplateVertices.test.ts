import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareHumanTongueLiningQuery } from "../skin-rig/prepareHumanTongueLiningQuery";
import type { IHumanBodyTemplateRegistration } from "./IHumanBodyTemplateRegistration";
import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import type { IHumanBodyWeightRows } from "./IHumanBodyWeightRows";
import { createHumanBodyWeightDenseRows } from "./createHumanBodyWeightDenseRows";
import { transferHumanTemplateVertices } from "./transferHumanTemplateVertices";

/** A flat square sheet, one metre wide and facing up. */
function sheet(cells: number): { positions: number[]; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i: number = 0; i <= cells; ++i)
    for (let j: number = 0; j <= cells; ++j) {
      positions.push(i / cells, j / cells, 0);
      if (i === cells || j === cells) continue;
      const a: number = i * (cells + 1) + j;
      const b: number = a + cells + 1;
      indices.push(a, b, b + 1, a, b + 1, a + 1);
    }
  return { positions, indices };
}

const TEMPLATE: ReturnType<typeof sheet> = sheet(4);
const SKIN: ReturnType<typeof sheet> = sheet(10);
const COUNT: number = SKIN.positions.length / 3;
/** The vertex whose direction the template has no counterpart for. */
const TURNED: number = 5 * 11 + 5;
/** The vertex the transfer must leave alone. */
const ANCHORED: number = 3 * 11 + 8;

function transfer(
  moving: Uint8Array,
): ReturnType<typeof transferHumanTemplateVertices> {
  const up = (count: number): number[] =>
    Array.from({ length: count }, (): number[] => [0, 0, 1]).flat();
  const normals: number[] = up(COUNT);
  normals[3 * TURNED + 2] = -1;
  const weights: number[] = new Array<number>(4 * COUNT).fill(0);
  weights[4 * ANCHORED] = 1;
  const input: IHumanBodyWeightBinding = {
    ...SKIN,
    normals,
    jointPositions: new Map(),
    coincident: Int32Array.from({ length: COUNT }, (_, v: number): number => v),
    palette: ["hips"],
    paletteIndex: new Map([["hips", 0]]),
    boneIndices: new Array<number>(4 * COUNT).fill(0),
    weights,
    rows: createHumanBodyWeightDenseRows(COUNT),
  };
  const positions: Float64Array = Float64Array.from(TEMPLATE.positions);
  // The transfer reads neither the template's weights nor its spline.
  const none: IHumanBodyWeightRows = {
    starts: new Uint32Array(26),
    slots: new Uint8Array(0),
    weights: new Float32Array(0),
  };
  return transferHumanTemplateVertices(
    input,
    {
      template: {
        ...none,
        positions: Float32Array.from(TEMPLATE.positions),
        indices: TEMPLATE.indices,
        joints: none,
      },
      spline: { map: (): void => {} } as unknown as IHumanBodyTemplateRegistration["spline"],
      positions,
      normals: Float64Array.from(up(positions.length / 3)),
      surface: prepareHumanTongueLiningQuery(
        positions,
        TEMPLATE.indices,
        false,
        true,
      ),
    },
    moving,
  );
}

/** One row as a map from template vertex to share, the still share at -1. */
function read(
  { vertices, rows }: ReturnType<typeof transfer>,
  v: number,
): Map<number, number> {
  const out: Map<number, number> = new Map();
  for (let k: number = 0; k < rows.counts[v]!; ++k) {
    const at: number = rows.starts[v]! + k;
    out.set(vertices[rows.slots[at]!] ?? -1, rows.weights[at]!);
  }
  return out;
}

describe("transferHumanTemplateVertices", (): void => {
  const every: Uint8Array = new Uint8Array(25).fill(1);

  test("a matched vertex's shares reproduce its place on the template", (): void => {
    const carried: ReturnType<typeof transfer> = transfer(every);
    for (let v: number = 0; v < COUNT; ++v) {
      if (v === TURNED || v === ANCHORED) continue;
      const point: number[] = [0, 0, 0];
      for (const [u, share] of read(carried, v))
        for (let axis: number = 0; axis < 3; ++axis)
          point[axis] =
            point[axis]! + share * TEMPLATE.positions[3 * u + axis]!;
      point.forEach((value: number, axis: number): void =>
        assert.ok(Math.abs(value - SKIN.positions[3 * v + axis]!) < 1e-12),
      );
    }
  });

  test("a vertex without a counterpart takes its neighbours' vertices, an anchored one none", (): void => {
    const carried: ReturnType<typeof transfer> = transfer(every);
    const row: Map<number, number> = read(carried, TURNED);
    let total: number = 0;
    for (const share of row.values()) {
      assert.ok(share >= 0);
      total += share;
    }
    assert.ok(Math.abs(total - 1) < 1e-12);
    // The template's middle vertex lies at the turned vertex's own place.
    assert.equal(
      [...row].reduce((a, b) => (b[1] > a[1] ? b : a))[0],
      2 * 5 + 2,
    );
    assert.equal(carried.rows.counts[ANCHORED], 0);
  });

  test("the vertices a field cannot move share one column", (): void => {
    const moving: Uint8Array = every.slice();
    moving.fill(0, 0, 10);
    const whole: ReturnType<typeof transfer> = transfer(every);
    const part: ReturnType<typeof transfer> = transfer(moving);
    assert.deepEqual(
      [...part.vertices],
      Array.from({ length: 15 }, (_, k: number): number => 10 + k),
    );
    for (let v: number = 0; v < COUNT; ++v) {
      if (v === TURNED) continue;
      const row: Map<number, number> = read(part, v);
      let still: number = 0;
      for (const [u, share] of read(whole, v))
        if (moving[u] === 0) still += share;
        else assert.ok(Math.abs(share - (row.get(u) ?? 0)) < 1e-12);
      assert.ok(Math.abs(still - (row.get(-1) ?? 0)) < 1e-12);
    }
  });
});
