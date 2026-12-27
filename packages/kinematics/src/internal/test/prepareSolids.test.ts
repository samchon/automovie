import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareSolids } from "./prepareSolids";
import { createDrive } from "./trial/createDrive";
import { withTimed } from "./trial/withTimed";

test("a missing link cannot select the last link of the preceding body", () => {
  withTimed(createDrive([]), ({ staging }) => {
    const pair = (body: string, link: string) => prepareSolids(staging, [
      { a: ["cart", "cartBody"], b: [body, link], gap: 0 },
    ]);
    assert.equal(pair("crate", "crateBody").pairs[0]!.pair.b, 1);
    assert.throws(() => pair("crate", "missing"), /Unknown link/);
    assert.throws(() => pair("missing", "crateBody"), /Unknown body/);
  });
});
