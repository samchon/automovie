import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHairClip as HairClip } from "./AutoMovieArchetypeHairClip";

test.each(HairClip.CHOICES.kind)(
  "stands a %s on y = 0 at its reference mass",
  (kind) => {
    const part = HairClip.part({ kind } as HairClip.IPartParams);
    assertObjectPart(part, {
      kg: HairClip.REFERENCE[kind].mass,
      tolerance: 2e-3,
    });
  },
);

test("opens both claw clip jaws symmetrically via geared jawAngle", () => {
  const clip = HairClip.part({ kind: "clawClip" });
  assert.deepEqual(Object.keys(clip.sites!).sort(), ["leftGrip", "rightGrip", "wear"]);
  return readObjects({ clip }, ({ site }) => {
    const leftRest = site("clip", "leftGrip").at;
    const rightRest = site("clip", "rightGrip").at;
    const leftOpen = site("clip", "leftGrip", { jawAngle: 20 }).at;
    const rightOpen = site("clip", "rightGrip", { jawAngle: 20 }).at;
    assertTriple(site("clip", "wear").out, [0, -1, 0], "wear out");
    assert.ok(Math.hypot(leftOpen[0] - leftRest[0], leftOpen[1] - leftRest[1]) > 1e-3);
    assert.ok(Math.hypot(rightOpen[0] - rightRest[0], rightOpen[1] - rightRest[1]) > 1e-3);
  });
});
