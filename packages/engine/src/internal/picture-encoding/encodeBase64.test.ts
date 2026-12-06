import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { encodeBase64 } from "./encodeBase64";

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

void test("matches the RFC 4648 section 10 test vectors", () => {
  const vectors: [string, string][] = [
    ["", ""],
    ["f", "Zg=="],
    ["fo", "Zm8="],
    ["foo", "Zm9v"],
    ["foob", "Zm9vYg=="],
    ["fooba", "Zm9vYmE="],
    ["foobar", "Zm9vYmFy"],
  ];
  for (const [input, output] of vectors) assert.equal(encodeBase64(bytes(input)), output);
});

void test("uses the last two alphabet letters for the top byte values", () => {
  assert.equal(encodeBase64(new Uint8Array([0xfb, 0xff, 0xff])), "+///");
});
