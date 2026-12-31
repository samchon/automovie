import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeScenicParadeBanner } from "./AutoMovieArchetypeScenicParadeBanner";

const ref = AutoMovieArchetypeScenicParadeBanner.REFERENCE;

test("stands the parade banner on both poles at its reference size and mass", () => {
  const part = AutoMovieArchetypeScenicParadeBanner.part();
  assertObjectPart(part, {
    kg: ref.mass,
    size: [ref.width + ref.poleDiameter, ref.poleHeight, ref.poleDiameter + ref.depth],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), [
    "face",
    "leftGrip",
    "leftSeam",
    "rightGrip",
    "rightSeam",
  ]);
});

test("places carrier grips on both poles below the panel", () =>
  readObjects({ banner: AutoMovieArchetypeScenicParadeBanner.part() }, ({ site }) => {
    const bare: number = ref.poleHeight - ref.panelHeight;
    assertTriple(site("banner", "leftGrip").at, [-0.5 * ref.width, 0.5 * bare, 0], "left grip");
    assertTriple(site("banner", "rightGrip").at, [0.5 * ref.width, 0.5 * bare, 0], "right grip");
    assertTriple(
      site("banner", "face").at,
      [0, ref.poleHeight - 0.5 * ref.panelHeight, 0.5 * ref.poleDiameter + ref.depth],
      "face",
    );
  }));

test("attaches a measured fabric panel to the fronts of both poles", () =>
  readObjects({
    banner: AutoMovieArchetypeScenicParadeBanner.part({
      width: 1.8, poleHeight: 2, poleDiameter: 0.04, panelHeight: 0.8, depth: 0.001,
      sheet: { fabric: { bending: 1e-4 }, source: "woven banner" },
    }),
  }, ({ site }) => {
    assertTriple(site("banner", "leftSeam").at, [-0.9, 1.6, 0.02], "left seam");
    assertTriple(site("banner", "rightSeam").at, [0.9, 1.6, 0.02], "right seam");
    assertTriple(site("banner", "face").at, [0, 1.6, 0.021], "fabric face");
  }));
