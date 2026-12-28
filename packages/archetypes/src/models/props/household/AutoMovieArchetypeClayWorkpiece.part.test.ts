import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeClayWorkpiece as Clay } from "./AutoMovieArchetypeClayWorkpiece";

test.each(["mound", "opened", "cylinder", "vessel"] as const)(
  "stands the %s clay workpiece at its reference height and mass",
  (kind) => {
    const ref = Clay.REFERENCE[kind];
    assertObjectPart(Clay.part({ kind }), {
      kg: ref.mass,
      size: [undefined, ref.height, undefined],
      tolerance: 5e-4,
    });
  },
);

test("places wheel mount, hollow floor and rim sites and exposes worked when later stages exist", () => {
  const vessel = Clay.REFERENCE.vessel;
  const staged = Clay.part({
    kind: "mound",
    later: [{ kind: "vessel", ...vessel }],
  });
  assert.ok("worked" in (staged.controls ?? {}));
  readObjects({ clay: Clay.part({ kind: "vessel" }) }, ({ site }) => {
    assertTriple(site("clay", "mount").at, [0, 0, 0], "wheel mount");
    assertTriple(site("clay", "mount").out, [0, -1, 0], "mount downward");
    assertTriple(site("clay", "inside").at, [0, vessel.floorThickness, 0], "hollow floor");
    assertTriple(
      site("clay", "rimTop").at,
      [0.25 * (vessel.rimDiameter + vessel.mouthDiameter), vessel.height, 0],
      "rim top",
    );
  });
});
