import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeScenicParadeBanner as Banner } from "./AutoMovieArchetypeScenicParadeBanner";

const ref = Banner.REFERENCE;

test("stands the parade banner on both poles at its reference size and mass", () => {
  const part = Banner.part();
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
  readObjects({ banner: Banner.part() }, ({ site }) => {
    const bare: number = ref.poleHeight - ref.panelHeight;
    assertTriple(site("banner", "leftGrip").at, [-0.5 * ref.width, 0.5 * bare, 0], "left grip");
    assertTriple(site("banner", "rightGrip").at, [0.5 * ref.width, 0.5 * bare, 0], "right grip");
    assertTriple(
      site("banner", "face").at,
      [0, ref.poleHeight - 0.5 * ref.panelHeight, 0.5 * ref.poleDiameter + ref.depth],
      "face",
    );
  }));
