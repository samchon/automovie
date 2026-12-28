import assert from "node:assert/strict";
import { test } from "vitest";

import { publishedSize } from "../../../internal/authored-measures/publishedSize";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeNecklace as Necklace } from "./AutoMovieArchetypeNecklace";

test.each(Necklace.KINDS)(
  "declares a %s necklace lying in XZ at its published mass and sites",
  (kind) => {
    const mass = publishedSize(Necklace.BANDS[kind].mass);
    const disc = publishedSize(Necklace.BANDS[kind].disc);
    const part = Necklace.part({ kind });
    assertObjectPart(part, {
      kg: mass,
      foot: -0.5 * disc,
      bare: kind === "chain" ? ["clasp"] : undefined,
      tolerance: 2e-3,
    });
    assert.deepEqual(
      Object.keys(part.sites!).sort(),
      ["face", "leftGrip", "mouth", "rightGrip", "wear"],
    );
  },
);

test("supports yielding cord matter and forward wear/face sockets", () => {
  const mass = publishedSize(Necklace.BANDS.ribbon.mass);
  const disc = publishedSize(Necklace.BANDS.ribbon.disc);
  const part = Necklace.part({
    kind: "ribbon",
    matter: { stretch: 1e3, bend: 1e-4, twist: 1e-4, damping: 0.05, source: "silk ribbon" },
  });
  assertObjectPart(part, { kg: mass, foot: -0.5 * disc, tolerance: 2e-3 });
  return readObjects({ neck: part }, ({ site }) => {
    assertTriple(site("neck", "wear").at, [0, 0, 0], "wear");
    assertTriple(site("neck", "wear").out, [0, 0, 1], "wear out");
    assertTriple(site("neck", "face").out, [0, 0, 1], "face out");
  });
});
