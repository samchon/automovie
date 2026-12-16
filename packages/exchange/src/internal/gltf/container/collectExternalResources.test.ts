import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { collectExternalResources } from "./collectExternalResources";

describe("collectExternalResources", (): void => {
  test("lists each external URI once, by code unit, apart from embedded and BIN data", (): void => {
    assert.deepEqual(
      collectExternalResources(
        [
          { uri: "z.bin", byteLength: 3 },
          { uri: "z.bin", byteLength: 3 },
          { uri: "data:application/octet-stream;base64,AA==", byteLength: 1 },
          { byteLength: 1 },
        ],
        [{ uri: "a.png" }, { uri: "A.png" }, { uri: "A.png" }, { bufferView: 0 }],
      ),
      [
        { uri: "A.png", kind: "image", byteLength: null },
        { uri: "a.png", kind: "image", byteLength: null },
        { uri: "z.bin", kind: "buffer", byteLength: 3 },
      ],
    );
  });

  test("refuses one URI declared with two roles or two lengths", (): void => {
    assert.throws((): ReturnType<typeof collectExternalResources> => collectExternalResources([{ uri: "a", byteLength: 1 }], [{ uri: "a" }]), {
      message: 'External URI "a" is declared as both a buffer and an image.',
    });
    assert.throws(
      (): ReturnType<typeof collectExternalResources> => collectExternalResources([{ uri: "a", byteLength: 1 }, { uri: "a", byteLength: 2 }], []),
      { message: 'External URI "a" is declared with conflicting resource roles or lengths.' },
    );
  });

  test("refuses an empty or non-string URI and a record that is not an object", (): void => {
    assert.throws((): ReturnType<typeof collectExternalResources> => collectExternalResources([{ uri: "", byteLength: 1 }], []), {
      message: "buffers[0].uri must be a non-empty URI string.",
    });
    assert.throws((): ReturnType<typeof collectExternalResources> => collectExternalResources([], [{}, { uri: 4 }]), {
      message: "images[1].uri must be a non-empty URI string.",
    });
    assert.throws((): ReturnType<typeof collectExternalResources> => collectExternalResources([null], []), { message: "buffers[0] must be an object." });
  });
});
