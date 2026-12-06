import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { digestSha256Bytes } from "../picture-encoding/digestSha256Bytes";
import { digestRenderText } from "./digestRenderText";

void test("digests ASCII text as its bytes, matching the FIPS 180-4 'abc' example", () => {
  assert.equal(
    digestRenderText("abc"),
    "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
});

void test("digests UTF-8 bytes, with a lone surrogate as U+FFFD", () => {
  // U+00E9 is C3 A9 and U+1F600 is F0 9F 98 80 (RFC 3629); a lone high
  // surrogate encodes as EF BF BD.
  assert.equal(
    digestRenderText("é\u{1f600}\ud800"),
    digestSha256Bytes(
      Uint8Array.of(0xc3, 0xa9, 0xf0, 0x9f, 0x98, 0x80, 0xef, 0xbf, 0xbd),
    ),
  );
});
