import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBowl } from "./AutoMovieArchetypeBowl";

test.each([
  ["ikea365", 0.44, 0.07],
  ["sunnyDay18", 0.477, 0.079],
  ["sunnyDayCereal", 0.3, 0.08],
] as const)("stands the maker's bowl %s on its foot", (model, kg, height) =>
  assertObjectPart(AutoMovieArchetypeBowl.part({ model }), { kg, size: [undefined, height, undefined] }),
);

test("hollows a bowl over its floor and weighs its wall", () =>
  readObjects(
    {
      thin: AutoMovieArchetypeBowl.part({ diameter: 0.2, height: 0.08, wall: 0.004 }),
      thick: AutoMovieArchetypeBowl.part({ diameter: 0.2, height: 0.08, wall: 0.008 }),
      wood: AutoMovieArchetypeBowl.part({ diameter: 0.2, height: 0.08, wall: 0.004, matter: "wood" }),
    },
    ({ site, weigh }) => {
      assertTriple(site("thin", "inside").at, [0, 0.004, 0], "floor");
      assertTriple(site("thick", "inside").at, [0, 0.008, 0], "thick floor");
      // Twice the wall is a little less than twice the porcelain.
      const ratio: number = weigh("thick").mass / weigh("thin").mass;
      assert.ok(ratio > 1.75 && ratio < 2, `${ratio}`);
      assert.ok(Math.abs(weigh("thin").mass / weigh("wood").mass - 2400 / 800) <= 1e-9);
    },
  ));

test("supports independent foot share and floor thickness on a specimen bowl", () =>
  readObjects(
    {
      bowl: AutoMovieArchetypeBowl.part({
        diameter: 0.24,
        height: 0.1,
        foot: 0.4,
        wall: 0.008,
        floor: 0.012,
        kg: 0.8,
      }),
    },
    ({ site }) => {
      assertTriple(site("bowl", "inside").at, [0, 0.012, 0], "thick floor");
    },
  ));
