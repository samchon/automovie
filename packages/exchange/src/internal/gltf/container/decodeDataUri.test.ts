import assert from "node:assert/strict";
import { test } from "vitest";
import { decodeDataUri } from "./decodeDataUri";

test("decodes literal Unicode, percent octets and canonical base64", (): void => {
  assert.deepEqual(
    decodeDataUri("data:,é%00💡", "image"),
    Uint8Array.of(0xc3, 0xa9, 0, 0xf0, 0x9f, 0x92, 0xa1),
  );
  const bytes: Uint8Array = decodeDataUri("data:;base64,gP8=", "buffer");
  assert.deepEqual(bytes, Uint8Array.of(128, 255));
  bytes[0] = 0;
  assert.deepEqual(
    decodeDataUri("data:;base64,gP8=", "buffer"),
    Uint8Array.of(128, 255),
  );
});

test("refuses incomplete escaping and nonzero base64 padding bits", (): void => {
  assert.throws(
    (): ReturnType<typeof decodeDataUri> => decodeDataUri("data:missing-delimiter", "image"),
    /image is not a complete data URI/u,
  );
  assert.throws(
    (): ReturnType<typeof decodeDataUri> => decodeDataUri("data:,broken%2", "image"),
    /image.*percent escape is incomplete/u,
  );
  for (const uri of ["data:;base64,gP9=", "data:;base64,AB=="])
    assert.throws(
      (): ReturnType<typeof decodeDataUri> => decodeDataUri(uri, "buffer"),
      /buffer.*base64 payload is not canonical/u,
    );
});
