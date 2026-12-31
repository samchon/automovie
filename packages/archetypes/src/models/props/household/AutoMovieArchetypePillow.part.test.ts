import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePillow } from "./AutoMovieArchetypePillow";

const { bed, throwCushion } = AutoMovieArchetypePillow.REFERENCE;

test.each([
  ["bed", bed],
  ["throwCushion", throwCushion],
] as const)("lays the %s pillow on its broad face at its reference size and mass", (kind, ref) =>
  assertObjectPart(AutoMovieArchetypePillow.part({ kind }), {
    kg: ref.mass,
    size: [ref.width, ref.thickness, ref.length],
  }),
);

test("places upper, lower and corner grips on a bed pillow", () =>
  readObjects({ pillow: AutoMovieArchetypePillow.part({ kind: "bed" }) }, ({ site }) => {
    assertTriple(site("pillow", "restFace").at, [0, bed.thickness, 0], "upper face");
    assertTriple(site("pillow", "restFace").out, [0, 1, 0], "upper normal");
    assertTriple(site("pillow", "centerHug").at, [0, 0, 0], "lower face");
    assertTriple(site("pillow", "centerHug").out, [0, -1, 0], "lower normal");
    const corner = AutoMovieArchetypePillow.BUILD.corner;
    assertTriple(
      site("pillow", "leftCornerGrip").at,
      [corner * bed.width, 0.5 * bed.thickness, corner * bed.length],
      "left corner",
    );
    assert.deepEqual(Object.keys(AutoMovieArchetypePillow.part().sites!).sort(), [
      "centerHug",
      "leftCornerGrip",
      "restFace",
      "rightCornerGrip",
    ]);
  }));

test("mirrors a stated pillow corner across its width without moving the two faces", () => {
  const size = { width: 0.6, length: 0.4, thickness: 0.14, seam: 0.01 };
  readObjects({
    inner: AutoMovieArchetypePillow.part({ ...size, build: { corner: 0.3 } }),
    outer: AutoMovieArchetypePillow.part({ ...size, build: { corner: 0.4 } }),
  }, ({ site }) => {
    for (const [id, x, z] of [["inner", 0.18, 0.12], ["outer", 0.24, 0.16]] as const) {
      assertTriple(site(id, "leftCornerGrip").at, [x, 0.07, z], "left");
      assertTriple(site(id, "rightCornerGrip").at, [-x, 0.07, z], "right");
      assertTriple(site(id, "restFace").at, [0, 0.14, 0], "upper face");
      assertTriple(site(id, "centerHug").at, [0, 0, 0], "lower face");
    }
  });
});
