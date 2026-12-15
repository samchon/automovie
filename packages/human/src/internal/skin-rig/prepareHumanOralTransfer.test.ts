import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import type { IHumanOralTransfer } from "./IHumanOralTransfer";
import { prepareHumanOralTransfer } from "./prepareHumanOralTransfer";

interface IOralTransferFixture {
  mouth: IAutoMovieHumanOralAnatomy;
  positions: number[];
  indices: number[];
  lining: Uint8Array;
  attached: Uint8Array;
  pivot: number[];
  jawWeights: Float64Array;
  opening: Float64Array;
  activeVertexCount: number;
}

function buildOralTransferFixture(
  extraDistantTriangles: number,
): IOralTransferFixture {
  const mouth: IAutoMovieHumanOralAnatomy = createHumanSkinTubeFace().mouth;
  const cx: number = mouth.jaw[0] / 1000 + 0.040;
  const cy: number = (mouth.menton[1] + mouth.subnasale) / 2000;
  const step: number = 0.002;
  // Compact 4-vertex oral patch: v0, v1 attached lining; v2, v3 unattached nearby skin.
  const positions: number[] = [
    cx, cy, 0,
    cx, cy + step, 0,
    cx + step, cy, 0,
    cx + step, cy + step, 0,
  ];
  const indices: number[] = [0, 1, 2, 1, 3, 2];
  const activeVertexCount: number = 4;
  const totalVertices: number = activeVertexCount + 3 * extraDistantTriangles;
  const lining: Uint8Array = new Uint8Array(totalVertices);
  const attached: Uint8Array = new Uint8Array(totalVertices);
  const jawWeights: Float64Array = new Float64Array(totalVertices);
  const opening: Float64Array = new Float64Array(3 * totalVertices);

  lining[0] = 1;
  lining[1] = 1;
  attached[0] = 1;
  attached[1] = 1;
  jawWeights[0] = 1;
  jawWeights[1] = 1;
  jawWeights[2] = 0;
  jawWeights[3] = 0;

  // Unrelated distant triangles well below menton (outside oral support reach).
  for (let t: number = 0; t < extraDistantTriangles; ++t) {
    const base: number = activeVertexCount + 3 * t;
    const x0: number = cx + 0.01 * t;
    const y0: number = mouth.menton[1] / 1000 - 0.50;
    positions.push(
      x0, y0, 0,
      x0 + 0.005, y0, 0,
      x0, y0 + 0.005, 0,
    );
    indices.push(base, base + 1, base + 2);
  }

  return {
    mouth,
    positions,
    indices,
    lining,
    attached,
    pivot: [mouth.jaw[0] / 1000, mouth.jaw[1] / 1000, 0],
    jawWeights,
    opening,
    activeVertexCount,
  };
}

describe("prepareHumanOralTransfer", (): void => {
  test("closure-prepare guard: skips prepare-time input reads in apply() and bind(), preserves exact uniform/rigid motions, isolates caller mutations, and stays invariant to distant unrelated triangles", (): void => {
    const fixture: IOralTransferFixture = buildOralTransferFixture(0);

    function wrapTypedArray<T extends Uint8Array | Float64Array>(
      raw: T,
      onRead: () => void,
    ): T {
      return new Proxy(raw, {
        get(target: T, prop: string | symbol): unknown {
          if (typeof prop === "string" && /^\d+$/.test(prop)) onRead();
          const value: unknown = Reflect.get(target, prop, target);
          return typeof value === "function"
            ? (value as (...args: unknown[]) => unknown).bind(target)
            : value;
        },
      });
    }

    let mouthReads: number = 0;
    const trackedMouth: IAutoMovieHumanOralAnatomy = new Proxy(fixture.mouth, {
      get(
        target: IAutoMovieHumanOralAnatomy,
        prop: string | symbol,
      ): unknown {
        if (
          prop === "menton" ||
          prop === "subnasale" ||
          prop === "width" ||
          prop === "jaw"
        )
          ++mouthReads;
        return Reflect.get(target, prop, target);
      },
    });
    let indexReads: number = 0;
    const trackedIndices: ArrayLike<number> = new Proxy(fixture.indices, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++indexReads;
        return Reflect.get(target, prop, target);
      },
    });
    let liningReads: number = 0;
    const trackedLining: Uint8Array = wrapTypedArray(fixture.lining, (): void => {
      ++liningReads;
    });
    let attachedReads: number = 0;
    const trackedAttached: Uint8Array = wrapTypedArray(
      fixture.attached,
      (): void => {
        ++attachedReads;
      },
    );
    let openingReads: number = 0;
    const trackedOpening: Float64Array = wrapTypedArray(
      fixture.opening,
      (): void => {
        ++openingReads;
      },
    );
    let posReads: number = 0;
    const trackedPositions: ArrayLike<number> = new Proxy(fixture.positions, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++posReads;
        return Reflect.get(target, prop, target);
      },
    });

    const transfer: IHumanOralTransfer | null = prepareHumanOralTransfer({
      positions: trackedPositions,
      indices: trackedIndices,
      mouth: trackedMouth,
      lining: trackedLining,
      attached: trackedAttached,
      pivot: fixture.pivot,
      jawWeights: fixture.jawWeights,
      opening: trackedOpening,
    });
    assert.ok(transfer !== null);
    assert.equal(transfer.vertices.length, fixture.activeVertexCount);

    const mouthAfter: number = mouthReads;
    const indicesAfter: number = indexReads;
    const liningAfter: number = liningReads;
    const attachedAfter: number = attachedReads;
    const openingAfter: number = openingReads;
    const posAfter: number = posReads;
    assert.ok(mouthAfter > 0 && indicesAfter > 0 && liningAfter > 0);
    assert.ok(attachedAfter > 0 && openingAfter > 0 && posAfter > 0);

    // Snapshot isolation: mutating indices, lining, attached, and opening after prepare
    // must not affect subsequent apply() or bind() invocations.
    fixture.indices.fill(0);
    fixture.lining.fill(0);
    fixture.attached.fill(0);
    fixture.opening.fill(99);

    // 1. Uniform constant shift with turn === undefined must be preserved exactly
    //    by quadratic B-spline partition of unity, with 0 position/input reads.
    const uniform: Float64Array = new Float64Array(fixture.positions.length);
    for (let v: number = 0; v < fixture.activeVertexCount; ++v) {
      uniform[3 * v] = 0.002;
      uniform[3 * v + 1] = -0.003;
      uniform[3 * v + 2] = 0.001;
    }
    transfer.apply(uniform);
    for (let v: number = 0; v < fixture.activeVertexCount; ++v) {
      assert.ok(Math.abs(uniform[3 * v]! - 0.002) <= 1e-12);
      assert.ok(Math.abs(uniform[3 * v + 1]! + 0.003) <= 1e-12);
      assert.ok(Math.abs(uniform[3 * v + 2]! - 0.001) <= 1e-12);
    }
    assert.equal(posReads, posAfter);

    // 2. Non-uniform shift: attached vertices (v0, v1) stay exact while unattached
    //    neighbors (v2, v3) move strictly into (0, 0.004) along +X.
    const diffShift: Float64Array = new Float64Array(fixture.positions.length);
    diffShift[0] = 0.004;
    diffShift[3] = 0.004;
    transfer.apply(diffShift);
    assert.equal(diffShift[0], 0.004);
    assert.equal(diffShift[3], 0.004);
    assert.ok(diffShift[6]! > 0 && diffShift[6]! < 0.004);
    assert.ok(diffShift[9]! > 0 && diffShift[9]! < 0.004);
    assert.equal(posReads, posAfter);

    // 3. bind() updates only unattached vertices (v2, v3) with strictly interior jaw share
    //    and performs zero reads of prepare-time inputs or positions.
    const boundShares: Map<number, number> = new Map();
    transfer.bind((vertex: number, share: number): void => {
      boundShares.set(vertex, share);
    });
    assert.deepEqual([...boundShares.keys()].sort((a: number, b: number): number => a - b), [2, 3]);
    assert.ok(boundShares.get(2)! > 0 && boundShares.get(2)! < 1);
    assert.ok(boundShares.get(3)! > 0 && boundShares.get(3)! < 1);
    assert.equal(posReads, posAfter);

    // 4. apply() with rigid jaw turn: exact turn call count === activeVertexCount,
    //    and zero reads of prepare-time topology/anatomy arrays.
    let turnCalls: number = 0;
    const rigidFixture: IOralTransferFixture = buildOralTransferFixture(0);
    rigidFixture.jawWeights.fill(1);
    const rigidTransfer: IHumanOralTransfer | null = prepareHumanOralTransfer({
      positions: rigidFixture.positions,
      indices: rigidFixture.indices,
      mouth: rigidFixture.mouth,
      lining: rigidFixture.lining,
      attached: rigidFixture.attached,
      pivot: rigidFixture.pivot,
      jawWeights: rigidFixture.jawWeights,
      opening: rigidFixture.opening,
    });
    assert.ok(rigidTransfer !== null);
    const angle: number = 0.2;
    const cosA: number = Math.cos(angle);
    const sinA: number = Math.sin(angle);
    const rigidTurn = (p: readonly number[], out: number[]): void => {
      ++turnCalls;
      const rx: number = p[0]! - rigidFixture.pivot[0]!;
      const ry: number = p[1]! - rigidFixture.pivot[1]!;
      out[0] = rigidFixture.pivot[0]! + cosA * rx - sinA * ry;
      out[1] = rigidFixture.pivot[1]! + sinA * rx + cosA * ry;
      out[2] = p[2]!;
    };
    const rigidShift: Float64Array = new Float64Array(rigidFixture.positions.length);
    const tmp: number[] = [0, 0, 0];
    for (let v: number = 0; v < rigidFixture.activeVertexCount; ++v) {
      const off: number = 3 * v;
      const pt: readonly number[] = [
        rigidFixture.positions[off]!,
        rigidFixture.positions[off + 1]!,
        rigidFixture.positions[off + 2]!,
      ];
      rigidTurn(pt, tmp);
      rigidShift[off] = tmp[0]! - pt[0]!;
      rigidShift[off + 1] = tmp[1]! - pt[1]!;
      rigidShift[off + 2] = tmp[2]! - pt[2]!;
    }
    const expectedRigid: Float64Array = Float64Array.from(rigidShift);
    turnCalls = 0;
    rigidTransfer.apply(rigidShift, rigidTurn);
    assert.equal(turnCalls, rigidFixture.activeVertexCount);
    for (let i: number = 0; i < expectedRigid.length; ++i)
      assert.ok(Math.abs(rigidShift[i]! - expectedRigid[i]!) <= 1e-12);

    // 5. Unrelated distant triangles invariance: adding 80 distant triangles keeps
    //    active vertices, turn call count, and diffused shifts strictly identical.
    const bigFixture: IOralTransferFixture = buildOralTransferFixture(80);
    const bigTransfer: IHumanOralTransfer | null = prepareHumanOralTransfer({
      positions: bigFixture.positions,
      indices: bigFixture.indices,
      mouth: bigFixture.mouth,
      lining: bigFixture.lining,
      attached: bigFixture.attached,
      pivot: bigFixture.pivot,
      jawWeights: bigFixture.jawWeights,
      opening: bigFixture.opening,
    });
    assert.ok(bigTransfer !== null);
    assert.deepEqual(bigTransfer.vertices, transfer.vertices);
    const bigShift: Float64Array = new Float64Array(bigFixture.positions.length);
    bigShift[0] = 0.004;
    bigShift[3] = 0.004;
    bigTransfer.apply(bigShift);
    for (let i: number = 0; i < 3 * fixture.activeVertexCount; ++i)
      assert.ok(Math.abs(bigShift[i]! - diffShift[i]!) <= 1e-12);

    // Zero re-reads of prepare-time inputs across all apply() and bind() calls on transfer.
    assert.equal(mouthReads, mouthAfter);
    assert.equal(indexReads, indicesAfter);
    assert.equal(liningReads, liningAfter);
    assert.equal(attachedReads, attachedAfter);
    assert.equal(openingReads, openingAfter);
  });
});
