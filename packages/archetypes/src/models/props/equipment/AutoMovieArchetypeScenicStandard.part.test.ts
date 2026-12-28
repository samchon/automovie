import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeScenicStandard as Standard } from "./AutoMovieArchetypeScenicStandard";

const ref = Standard.REFERENCE;

test.each(Standard.KINDS)("stands the %s standard on its staff at its reference size and mass", (kind) => {
  const part = Standard.part({ kind });
  assertObjectPart(part, {
    kg: ref.mass,
    size: [ref.headSpan, ref.length, ref.shaftDiameter + ref.faceDepth],
    tolerance: 2e-3,
  });
  assert.deepEqual(
    Object.keys(part.sites!).sort(),
    kind === "banner" ? ["face", "grip", "seam"] : ["face", "grip"],
  );
});

test("places grip below the head and face ahead of the staff", () =>
  readObjects({ standard: Standard.part({ kind: "banner" }) }, ({ site }) => {
    const topY: number = ref.length - 0.5 * ref.shaftDiameter;
    const clear: number = topY - ref.headSpan;
    assertTriple(site("standard", "grip").at, [0, 0.5 * clear, 0], "staff grip");
    assertTriple(
      site("standard", "face").at,
      [0, topY - 0.5 * ref.headSpan, 0.5 * ref.shaftDiameter + ref.faceDepth],
      "face",
    );
  }));
