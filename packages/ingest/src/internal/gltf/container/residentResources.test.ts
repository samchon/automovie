import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { collectExternalResources } from "./collectExternalResources";
import { fileExtension } from "./fileExtension";
import { validatePayloadClosure } from "./validatePayloadClosure";

describe("glTF resident resources", (): void => {
  test("looks for a case-insensitive suffix only in the final component", (): void => {
    assert.equal(fileExtension("assets.v2/actor.high.GLB"), ".glb");
    assert.equal(fileExtension("assets.v2/actor"), "");
  });

  test("deduplicates compatible URI roles without including embedded data", (): void => {
    assert.deepEqual(
      collectExternalResources(
        [
          { uri: "z.bin", byteLength: 3 },
          { uri: "z.bin", byteLength: 3 },
          { uri: "data:application/octet-stream;base64,AA==", byteLength: 1 },
          { byteLength: 1 },
        ],
        [{ uri: "A.png" }, { uri: "A.png" }, { bufferView: 0 }],
      ),
      [
        { uri: "A.png", kind: "image", byteLength: null },
        { uri: "z.bin", kind: "buffer", byteLength: 3 },
      ],
    );
    assert.throws(
      () => collectExternalResources([{ uri: "a", byteLength: 1 }], [{ uri: "a" }]),
      /both a buffer and an image/u,
    );
  });

  test("resolves each declared sidecar occurrence and bypasses the resolver for data URIs", (): void => {
    const lookups: string[] = [];
    const resident: Uint8Array = Uint8Array.of(8, 9);
    const result: Uint8Array[] = validatePayloadClosure({
      format: "gltf",
      bin: null,
      buffers: [
        { uri: "mesh.bin", byteLength: 2 },
        { uri: "data:application/octet-stream;base64,AQID", byteLength: 3 },
        { uri: "mesh.bin", byteLength: 2 },
      ],
      bufferViews: [{ buffer: 1, byteOffset: 1, byteLength: 2 }],
      images: [{ uri: "skin.png" }, { bufferView: 0 }],
      resolveResource(uri: string): Uint8Array {
        lookups.push(uri);
        return resident;
      },
    });
    assert.deepEqual(lookups, ["mesh.bin", "mesh.bin", "skin.png"]);
    assert.equal(result[0], resident);
    assert.deepEqual(result[1], Uint8Array.of(1, 2, 3));
    assert.equal(result[2], resident);
  });

  test("admits BIN padding and keeps it outside the declared view extent", (): void => {
    const bin: Uint8Array = Uint8Array.of(9, 8, 7, 6, 5, 0, 0, 0);
    const input: Parameters<typeof validatePayloadClosure>[0] = {
      format: "glb",
      bin,
      buffers: [{ byteLength: 5 }],
      bufferViews: [{ buffer: 0, byteOffset: 2, byteLength: 3 }],
      images: [],
    };
    assert.equal(validatePayloadClosure(input)[0], bin);
    assert.throws(
      () => validatePayloadClosure({
        ...input,
        bufferViews: [{ buffer: 0, byteOffset: 2, byteLength: 4 }],
      }),
      /range 2\.\.6 exceeds.*byteLength 5/u,
    );
  });
});
