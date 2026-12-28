import assert from "node:assert/strict";
import { test } from "vitest";

import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeSiegeEngine as Siege } from "./AutoMovieArchetypeSiegeEngine";

test.each(Siege.KINDS)(
  "stands a %s siege engine on y = 0 at its reference mass with working controls",
  (kind) => {
    const part = Siege.part({ kind });
    assertObjectPart(part, {
      kg: Siege.REFERENCE[kind].mass!,
      tolerance: 5e-3,
    });
    assert.deepEqual(Object.keys(part.sites!).sort(), ["frame", "pin", "pouch", "winch"]);
  },
);

test("supports a hung sling whose pouch turns independently of the throwing arm", () => {
  const part = Siege.part({ kind: "trebuchet", slingLength: 3 });
  assertObjectPart(part, {
    kg: Siege.REFERENCE.trebuchet.mass!,
    tolerance: 5e-3,
  });
  return readObjects({ trebuchet: part }, ({ site }) => {
    const rest = site("trebuchet", "pouch").at;
    const swung = site("trebuchet", "pouch", { sling: 90 }).at;
    assert.ok(Math.abs(swung[1] - rest[1]) > 1, "sling swings pouch vertically");
  });
});
