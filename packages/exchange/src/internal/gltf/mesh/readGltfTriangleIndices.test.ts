import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "../IGltfStructure";
import { readGltfTriangleIndices } from "./readGltfTriangleIndices";

/** Build a minimal glTF structure containing one unsigned-short scalar index accessor. */
function makeStructure(indices: readonly number[]): IGltfStructure {
  const bytes: Uint8Array = new Uint8Array(indices.length * 2);
  const view: DataView = new DataView(bytes.buffer);
  indices.forEach((value: number, i: number): void => view.setUint16(i * 2, value, true));
  return {
    source: {
      accessors: [
        {
          bufferView: 0,
          componentType: 5123,
          count: indices.length,
          type: "SCALAR",
        },
      ],
      bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: bytes.length }],
      payloads: [bytes],
      findings: [],
    },
    nodes: [],
    cameras: [],
    skins: [],
    clips: [],
  } as unknown as IGltfStructure;
}

describe("readGltfTriangleIndices", (): void => {
  test("triangulates indexed and unindexed strips and fans into exact output buffers without unnecessary accessor reads", (): void => {
    const empty: IGltfStructure = makeStructure([]);
    assert.equal(readGltfTriangleIndices(empty, undefined, 6, 4, []), null);
    assert.deepEqual(
      readGltfTriangleIndices(empty, undefined, 2, 5, []),
      new Uint32Array(0),
    );

    for (const count of [8, 16]) {
      for (const mode of [5, 6] as const) {
        let unindexedAccessorReads: number = 0;
        const watchedEmpty: IGltfStructure = {
          ...empty,
          source: {
            ...empty.source,
            accessors: new Proxy(empty.source.accessors, {
              get(target: unknown[], prop: string | symbol): unknown {
                if (typeof prop === "string" && /^\d+$/u.test(prop))
                  ++unindexedAccessorReads;
                return Reflect.get(target, prop, target);
              },
            }),
          },
        };
        const unindexed: Uint32Array | null | undefined = readGltfTriangleIndices(
          watchedEmpty,
          undefined,
          count,
          mode,
          [],
        );
        assert.equal(unindexedAccessorReads, 0);
        assert.ok(unindexed instanceof Uint32Array);
        assert.equal(unindexed.byteOffset, 0);
        assert.equal(unindexed.buffer.byteLength, (count - 2) * 3 * 4);

        // Verify exact winding order for strip (even: i, i+1, i+2; odd: i+1, i, i+2) and fan (0, i, i+1).
        const expected: number[] = [];
        if (mode === 5) {
          for (let i: number = 0; i + 2 < count; ++i)
            expected.push(...(i % 2 === 0 ? [i, i + 1, i + 2] : [i + 1, i, i + 2]));
        } else {
          for (let i: number = 1; i + 1 < count; ++i)
            expected.push(0, i, i + 1);
        }
        assert.deepEqual([...unindexed], expected);

        // Indexed variant reads the index accessor once and maps through its values cleanly.
        const mapped: number[] = Array.from({ length: count }, (_, i: number): number => 100 + i * 2);
        const rawIndexed: IGltfStructure = makeStructure(mapped);
        let indexedAccessorReads: number = 0;
        const indexedStructure: IGltfStructure = {
          ...rawIndexed,
          source: {
            ...rawIndexed.source,
            accessors: new Proxy(rawIndexed.source.accessors, {
              get(target: unknown[], prop: string | symbol): unknown {
                if (prop === "0") ++indexedAccessorReads;
                return Reflect.get(target, prop, target);
              },
            }),
          },
        };
        const findings: IAutoMovieGltfInspection.IFinding[] = [];
        const indexed: Uint32Array | null | undefined = readGltfTriangleIndices(
          indexedStructure,
          0,
          count,
          mode,
          findings,
        );
        assert.equal(indexedAccessorReads, 1);
        assert.deepEqual(findings, []);
        assert.ok(indexed instanceof Uint32Array);
        assert.equal(indexed.buffer.byteLength, (count - 2) * 3 * 4);
        assert.deepEqual(
          [...indexed],
          expected.map((vertex: number): number => mapped[vertex]!),
        );
      }
    }

    // Malformed index accessor returns undefined and records a finding.
    const badFindings: IAutoMovieGltfInspection.IFinding[] = [];
    assert.equal(readGltfTriangleIndices(empty, 99, 6, 5, badFindings), undefined);
    assert.equal(badFindings.length, 1);
  });
});
