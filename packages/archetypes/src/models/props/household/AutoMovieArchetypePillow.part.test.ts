import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePillow as Pillow } from "./AutoMovieArchetypePillow";

const { bed, throwCushion } = Pillow.REFERENCE;

test.each([
  ["bed", bed],
  ["throwCushion", throwCushion],
] as const)("lays the %s pillow on its broad face at its reference size and mass", (kind, ref) =>
  assertObjectPart(Pillow.part({ kind }), {
    kg: ref.mass,
    size: [ref.width, ref.thickness, ref.length],
  }),
);

test("places upper, lower and corner grips on a bed pillow", () =>
  readObjects({ pillow: Pillow.part({ kind: "bed" }) }, ({ site }) => {
    assertTriple(site("pillow", "restFace").at, [0, bed.thickness, 0], "upper face");
    assertTriple(site("pillow", "restFace").out, [0, 1, 0], "upper normal");
    assertTriple(site("pillow", "centerHug").at, [0, 0, 0], "lower face");
    assertTriple(site("pillow", "centerHug").out, [0, -1, 0], "lower normal");
    const corner = Pillow.BUILD.corner;
    assertTriple(
      site("pillow", "leftCornerGrip").at,
      [corner * bed.width, 0.5 * bed.thickness, corner * bed.length],
      "left corner",
    );
    assert.deepEqual(Object.keys(Pillow.part().sites!).sort(), [
      "centerHug",
      "leftCornerGrip",
      "restFace",
      "rightCornerGrip",
    ]);
  }));
