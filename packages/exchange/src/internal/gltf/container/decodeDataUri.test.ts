import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { decodeDataUri } from "./decodeDataUri";

test("decodes literal Unicode, percent octets and canonical base64", (): void => {
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  assert.deepEqual(
    decodeDataUri("data:,é%00💡", "image", findings),
    Uint8Array.of(0xc3, 0xa9, 0, 0xf0, 0x9f, 0x92, 0xa1),
  );
  const bytes: Uint8Array = decodeDataUri("data:;base64,gP8=", "buffer", findings);
  assert.deepEqual(bytes, Uint8Array.of(128, 255));
  bytes[0] = 0;
  assert.deepEqual(
    decodeDataUri("data:;base64,gP8=", "buffer", findings),
    Uint8Array.of(128, 255),
  );
  assert.deepEqual(decodeDataUri("data:;base64,+/+/", "buffer", findings), Uint8Array.of(251, 255, 191));
  assert.deepEqual(findings, []);
});

test("reads incomplete escapes and base64 that is not canonical, and says so", (): void => {
  for (const [uri, bytes] of [
    ["data:,%4%41", [0x25, 0x34, 0x41]],
    ["data:;base64,gP9=", [128, 255]],
    ["data:;base64,AB==", [0]],
    ["data:;base64,gP8", [128, 255]],
    ["data:;base64,AAAAA", [0, 0, 0]],
  ] as const) {
    const findings: IAutoMovieGltfInspection.IFinding[] = [];
    assert.deepEqual([...decodeDataUri(uri, "buffer", findings)], bytes, uri);
    assert.deepEqual(findings.map(({ path }): string => path), ["buffer"], uri);
  }
});

test("finds no bytes without a comma or in text of another alphabet", (): void => {
  assert.throws((): unknown => decodeDataUri("data:missing-delimiter", "image", []), /^ImportFault: image: .*no comma/u);
  assert.throws((): unknown => decodeDataUri("data:;base64,g*==", "image", []), /Character 1 of its base64 text/u);
});
