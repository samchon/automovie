import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePillow } from "./AutoMovieArchetypePillow";

const { bed, throwCushion } = AutoMovieArchetypePillow.REFERENCE;

test.each([
  ["bed", bed],
  ["throwCushion", throwCushion],
] as const)("lays the %s pillow at its reference size and mass", (kind, ref) =>
  assertObjectPart(AutoMovieArchetypePillow.part({ kind }), {
    kg: ref.mass,
    size: [ref.width, ref.thickness, ref.length],
  }),
);

test("places upper, lower and corner grips on a pillow", () =>
  readObjects({ pillow: AutoMovieArchetypePillow.part() }, ({ site }) => {
    assertTriple(site("pillow", "restFace").at, [0, bed.thickness, 0], "upper face");
    assertTriple(site("pillow", "restFace").out, [0, 1, 0], "upper normal");
    assertTriple(site("pillow", "centerHug").at, [0, 0, 0], "lower face");
    assertTriple(site("pillow", "centerHug").out, [0, -1, 0], "lower normal");
    const corner = AutoMovieArchetypePillow.BUILD.corner;
    assertTriple(site("pillow", "leftCornerGrip").at, [corner * bed.width, 0.5 * bed.thickness, corner * bed.length], "left corner");
  }));
