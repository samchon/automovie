import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCleaning as Cleaning } from "./AutoMovieArchetypeCleaning";

const INCH: number = 0.0254;

test.each([
  ["cloth", 0.019, [0.16, 0.012, 0.16]],
  ["sponge", 0.012, [2.6 * INCH, 0.65 * INCH, 4.4 * INCH]],
] as const)("lays a %s on the origin at its size and mass", (kind, kg, size) =>
  assertObjectPart(Cleaning.part({ kind }), { kg, size }),
);

test("wipes with the underside of a sponge under the hand", () =>
  readObjects(
    { own: Cleaning.part({ kind: "sponge", width: 0.1, length: 0.2, thickness: 0.05 }) },
    ({ site, weigh }) => {
      assertTriple(site("own", "face").at, [0, 0, 0], "wiping face");
      assertTriple(site("own", "face").out, [0, -1, 0], "down");
      assertTriple(site("own", "grip").at, [0, 0.05, 0], "hand");
      // Foam of 30 kg/m3.
      assert.ok(Math.abs(weigh("own").mass - 0.03) <= 1e-9);
    },
  ));
