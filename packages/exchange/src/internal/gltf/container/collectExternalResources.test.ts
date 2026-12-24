import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { collectExternalResources } from "./collectExternalResources";

describe("collectExternalResources", (): void => {
  test("lists each external URI once, by code unit, apart from embedded and BIN data", (): void => {
    const findings: IAutoMovieGltfInspection.IFinding[] = [];
    assert.deepEqual(
      collectExternalResources(
        [
          { uri: "z.bin", byteLength: 3 },
          { uri: "z.bin", byteLength: 3 },
          { uri: "data:application/octet-stream;base64,AA==", byteLength: 1 },
          { byteLength: 1 },
          // Without a length of its own it has that of its bytes, or no place in the list.
          { uri: "b.bin" },
          { uri: "c.bin", byteLength: -1 },
        ],
        [new Uint8Array(3), new Uint8Array(3), new Uint8Array(1), new Uint8Array(1), new Uint8Array(5), null],
        [{ uri: "a.png" }, { uri: "A.png" }, { uri: "A.png" }, { bufferView: 0 }],
        findings,
      ),
      [
        { uri: "A.png", kind: "image", byteLength: null },
        { uri: "a.png", kind: "image", byteLength: null },
        { uri: "b.bin", kind: "buffer", byteLength: 5 },
        { uri: "z.bin", kind: "buffer", byteLength: 3 },
      ],
    );
    assert.deepEqual(findings, []);
  });

  test("keeps the first of two roles or lengths and names the second", (): void => {
    const findings: IAutoMovieGltfInspection.IFinding[] = [];
    assert.deepEqual(collectExternalResources([{ uri: "a", byteLength: 1 }], [null], [{ uri: "a" }], findings), [
      { uri: "a", kind: "buffer", byteLength: 1 },
    ]);
    assert.deepEqual(
      collectExternalResources([{ uri: "a", byteLength: 1 }, { uri: "a", byteLength: 2 }], [null, null], [], findings),
      [{ uri: "a", kind: "buffer", byteLength: 1 }],
    );
    assert.deepEqual(findings.map(({ path }): string => path), ["images[0].uri", "buffers[1].uri"]);
  });
});
