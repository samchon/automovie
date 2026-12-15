import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanSkinContactSampleResult } from "./IHumanSkinContactSampleResult";
import type { IHumanSkinContactWorkerDispatch } from "./IHumanSkinContactWorkerDispatch";
import { collectTransferableSampleBuffers } from "./collectTransferableSampleBuffers";
import { runHumanSkinContactWorker } from "./runHumanSkinContactWorker";

function collectFromArray(
  results: readonly IHumanSkinContactSampleResult[],
): readonly ArrayBuffer[] {
  return collectTransferableSampleBuffers(
    results.length,
    (index: number): IHumanSkinContactSampleResult => results[index]!,
  );
}

describe("runHumanSkinContactWorker", (): void => {
  test("refuses the main thread and unrelated workers before constructing a dispatch", (): void => {
    let calls: number = 0;
    assert.throws(
      (): void =>
        runHumanSkinContactWorker(
          (): IHumanSkinContactWorkerDispatch => {
            ++calls;
            throw new Error("Unexpected dispatch outside the contact pool");
          },
        ),
      /must execute inside a worker_threads worker/u,
    );
    assert.equal(calls, 0);
  });

  test("collectTransferableSampleBuffers handles 0, 1, 2, 3+ distinct buffers, aliases, slices, and SharedArrayBuffers", (): void => {
    const emptyI32: Int32Array = new Int32Array(0);
    const emptyF64: Float64Array = new Float64Array(0);
    assert.deepEqual(collectFromArray([]), []);
    assert.deepEqual(
      collectFromArray([{ vertices: emptyI32, shifts: emptyF64 }]),
      [],
    );

    const oneV: Int32Array = new Int32Array([1, 2]);
    assert.deepEqual(
      collectFromArray([{ vertices: oneV, shifts: emptyF64 }]),
      [oneV.buffer],
    );

    const twoV: Int32Array = new Int32Array([1, 2]);
    const twoS: Float64Array = new Float64Array([0.1, 0.2, 0.3]);
    assert.deepEqual(collectFromArray([{ vertices: twoV, shifts: twoS }]), [
      twoV.buffer,
      twoS.buffer,
    ]);

    const sharedAliasV: Int32Array = new Int32Array([7]);
    const uniqueS1: Float64Array = new Float64Array([1, 2, 3]);
    const uniqueV2: Int32Array = new Int32Array([8]);
    const uniqueS2: Float64Array = new Float64Array([4, 5, 6]);
    const sabBacking: SharedArrayBuffer = new SharedArrayBuffer(16);
    const sabV: Int32Array = new Int32Array(sabBacking);
    const sliceBacking: ArrayBuffer = new ArrayBuffer(32);
    const subSliceS: Float64Array = new Float64Array(sliceBacking, 8, 2);
    const results: IHumanSkinContactSampleResult[] = [
      { vertices: sharedAliasV, shifts: uniqueS1 },
      { vertices: sharedAliasV, shifts: uniqueS2 },
      { vertices: uniqueV2, shifts: subSliceS },
      { vertices: sabV, shifts: emptyF64 },
    ];
    assert.deepEqual(collectFromArray(results), [
      uniqueS1.buffer,
      uniqueS2.buffer,
      uniqueV2.buffer,
    ]);
  });
});
