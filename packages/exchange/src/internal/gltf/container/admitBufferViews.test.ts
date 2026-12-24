import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { admitBufferViews } from "./admitBufferViews";

/** Whether each view was kept, and the places of the findings. */
function admit(
  views: Record<string, unknown>[],
  byteLength: number,
  payload: Uint8Array | null = new Uint8Array(8),
): { kept: boolean[]; paths: string[] } {
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const admitted: unknown[] = admitBufferViews(views, [{ byteLength }], [payload], findings);
  return { kept: admitted.map((view): boolean => view !== null), paths: findings.map(({ path }): string => path) };
}

test("keeps a view that ends inside its bytes and names one past the declared length", (): void => {
  assert.deepEqual(admit([{ buffer: 0, byteOffset: 2, byteLength: 3 }], 5), { kept: [true], paths: [] });
  assert.deepEqual(admit([{ buffer: 0, byteOffset: 2, byteLength: 4 }], 5), { kept: [true], paths: ["bufferViews[0]"] });
  assert.deepEqual(admit([{ buffer: 0, byteOffset: 5, byteLength: 4 }], 9), { kept: [false], paths: ["bufferViews[0]"] });
});

test("leaves out a view without a buffer or a length and uses a stride that the format forbids", (): void => {
  assert.deepEqual(
    admit([{ buffer: 1, byteLength: 1 }, { buffer: 0 }, { buffer: 0, byteLength: 1, byteOffset: -1 }], 8),
    { kept: [false, false, false], paths: ["bufferViews[0].buffer", "bufferViews[1].byteLength", "bufferViews[2].byteOffset"] },
  );
  assert.deepEqual(
    admit([{ buffer: 0, byteLength: 8, byteStride: 4 }, { buffer: 0, byteLength: 8, byteStride: 6 }, { buffer: 0, byteLength: 8, byteStride: 0 }], 8),
    { kept: [true, true, false], paths: ["bufferViews[1].byteStride", "bufferViews[2].byteStride"] },
  );
});

test("says nothing more about a buffer without bytes", (): void => {
  assert.deepEqual(admit([{ buffer: 0, byteLength: 8 }], 8, null), { kept: [false], paths: [] });
});
