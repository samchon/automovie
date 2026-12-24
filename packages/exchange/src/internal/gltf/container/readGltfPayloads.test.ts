import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IReadGltfPayloadsProps } from "./IReadGltfPayloadsProps";
import { readGltfPayloads } from "./readGltfPayloads";

/** Reads payloads and returns the places of the findings beside them. */
function read(props: Partial<IReadGltfPayloadsProps>): { payloads: (Uint8Array | null)[]; paths: string[] } {
  const findings: IReadGltfPayloadsProps["findings"] = [];
  const payloads: (Uint8Array | null)[] = readGltfPayloads({ format: "gltf", bin: null, buffers: [], ...props, findings });
  return { payloads, paths: findings.map(({ path }): string => path) };
}

describe("readGltfPayloads", (): void => {
  test("borrows resolved sidecars and decodes data URIs in declared buffer order", (): void => {
    const resident: Uint8Array = Uint8Array.of(8, 9);
    const { payloads, paths } = read({
      buffers: [
        { uri: "mesh.bin", byteLength: 2 },
        { uri: "data:application/octet-stream;base64,AQID", byteLength: 3 },
        { uri: "mesh.bin", byteLength: 2 },
      ],
      resolveResource: (uri: string): Uint8Array | null => (uri === "mesh.bin" ? resident : null),
    });
    assert.equal(payloads.length, 3);
    assert.equal(payloads[0], resident);
    assert.deepEqual(payloads[1], Uint8Array.of(1, 2, 3));
    assert.equal(payloads[2], resident);
    assert.deepEqual(paths, []);
  });

  test("reads the present bytes of another length and keeps the place of a missing buffer", (): void => {
    const pair: Uint8Array = Uint8Array.of(1, 2);
    const { payloads, paths } = read({
      buffers: [
        { uri: "gone.bin", byteLength: 1 },
        { uri: "pair.bin", byteLength: 3 },
        { uri: "pair.bin" },
        { uri: 4, byteLength: 1 },
      ],
      resolveResource: (uri: string): Uint8Array | null => (uri === "pair.bin" ? pair : null),
    });
    assert.deepEqual(payloads, [null, pair, pair, null]);
    assert.deepEqual(paths, ["buffers[0].uri", "buffers[1].byteLength", "buffers[2].byteLength", "buffers[3].uri"]);
  });

  test("admits up to three BIN padding bytes and names any other length", (): void => {
    const bin: Uint8Array = Uint8Array.of(9, 8, 7, 6, 5, 0, 0, 0);
    for (const [byteLength, paths] of [
      [5, []],
      [8, []],
      [4, ["buffers[0].byteLength"]],
      [9, ["buffers[0].byteLength"]],
    ] as const)
      assert.deepEqual(read({ format: "glb", bin, buffers: [{ byteLength }] }), { payloads: [bin], paths }, `${byteLength}`);
  });

  test("binds the BIN chunk to the first buffer of a binary container alone", (): void => {
    const bin: Uint8Array = Uint8Array.of(1);
    assert.deepEqual(read({ format: "glb", bin }), { payloads: [], paths: ["BIN"] });
    assert.deepEqual(
      read({ format: "glb", bin, buffers: [{ uri: "data:application/octet-stream;base64,Ag==", byteLength: 1 }] }),
      { payloads: [Uint8Array.of(2)], paths: ["BIN"] },
    );
    assert.deepEqual(read({ format: "glb", bin, buffers: [{ byteLength: 1 }, { byteLength: 1 }] }), {
      payloads: [bin, null],
      paths: ["buffers[1].uri"],
    });
    for (const format of ["glb", "gltf"] as const)
      assert.deepEqual(read({ format, buffers: [{ byteLength: 1 }] }), { payloads: [null], paths: ["buffers[0].uri"] });
  });
});
