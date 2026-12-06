import assert from "node:assert/strict";
import { test } from "node:test";

import type { IMp4Box } from "./IMp4Box";
import { readMp4BoxHeader } from "./readMp4BoxHeader";

test("MP4 headers interpret ordinary, parent-sized and extended ISO box lengths", () => {
  const cases: readonly [string, number, IMp4Box][] = [
    ["0000000866726565", 16, { type: "free", start: 8, end: 8 }],
    ["000000006d646174", 63, { type: "mdat", start: 8, end: 63 }],
    [
      "000000016d6f6f760000000000000014",
      20,
      { type: "moov", start: 16, end: 20 },
    ],
  ];
  for (const [header, available, expected] of cases)
    assert.deepEqual(readMp4BoxHeader(Buffer.from(header, "hex"), available), expected);
});

test("MP4 headers refuse missing bytes, parent overruns and unsafe sizes", () => {
  const cases: readonly [string, number, RegExp][] = [
    ["00000008667265", 64, /box header is truncated/u],
    ["000000016d6f6f76", 64, /large box header is truncated/u],
    ["0000000766726565", 64, /free box overruns its parent/u],
    ["0000000966726565", 8, /free box overruns its parent/u],
    ["000000016d6f6f760020000000000000", Number.MAX_SAFE_INTEGER, /box is too large/u],
  ];
  for (const [header, available, expected] of cases)
    assert.throws(() => readMp4BoxHeader(Buffer.from(header, "hex"), available), expected);
});
