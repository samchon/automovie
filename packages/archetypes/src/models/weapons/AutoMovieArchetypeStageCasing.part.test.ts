import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageCasing } from "./AutoMovieArchetypeStageCasing";

test("stands a spent .30-06 case at its catalogued length and rim", () => {
  const part = AutoMovieArchetypeStageCasing.part();
  assertObjectPart(part, { kg: 0.013, size: [0.01204, 0.0633, 0.01204] });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["grip", "mouth"]);
  readObjects({ casing: part }, ({ site }) => {
    // The body runs from the rim, 1.2 mm thick, to the shoulder, 14 mm under the mouth.
    assertTriple(site("casing", "grip").at, [0, (0.0012 + 0.0493) / 2, 0], "grip");
    assertTriple(site("casing", "mouth").at, [0, 0.0633, 0], "mouth");
  });
});

test("weighs another case as brass and a stated one as stated", () =>
  readObjects(
    {
      stated: AutoMovieArchetypeStageCasing.part({ length: 0.08, kg: 0.02 }),
      own: AutoMovieArchetypeStageCasing.part({ length: 0.0633 }),
      longer: AutoMovieArchetypeStageCasing.part({ length: 0.0733 }),
    },
    ({ weigh }) => {
      assert.ok(Math.abs(weigh("stated").mass - 0.02) <= 1e-9);
      // A centimetre more of the 0.4 mm shell, which narrows evenly from 11.96 to 11.2 mm.
      const more: number = 8530 * Math.PI * 0.0004 * ((0.01196 + 0.0112) / 2 - 0.0004) * 0.01;
      assert.ok(Math.abs(weigh("longer").mass - weigh("own").mass - more) <= 1e-9);
    },
  ));
