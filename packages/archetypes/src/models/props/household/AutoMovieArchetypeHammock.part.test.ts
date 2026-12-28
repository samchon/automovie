import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHammock as Hammock } from "./AutoMovieArchetypeHammock";

const ref = Hammock.REFERENCE;

test("stands the hammock between its posts and swings on hanger", () => {
  const part = Hammock.part();
  assertObjectPart(part, {
    kg: ref.mass,
    size: [ref.span + ref.postDiameter, ref.anchorHeight, ref.bedWidth],
    tolerance: ref.ropeDiameter,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["top"]);
  assert.deepEqual(Object.keys(part.controls ?? {}).sort(), ["hanger"]);
});

test("swings the hammock bed about its anchor line and exposes load when laden", () => {
  const laden = Hammock.part({ laden: ref.sag + 0.12 });
  assert.deepEqual(Object.keys(laden.controls ?? {}).sort(), ["hanger", "load"]);
  readObjects({ hammock: Hammock.part() }, ({ site }) => {
    const restY: number = ref.barHeight - ref.sag + 0.5 * ref.bedThickness;
    const drop: number = ref.anchorHeight - restY;
    assertTriple(site("hammock", "top").at, [0, restY, 0], "bed at rest");
    const rad: number = (30 * Math.PI) / 180;
    assertTriple(
      site("hammock", "top", { hanger: 30 }).at,
      [0, ref.anchorHeight - drop * Math.cos(rad), -drop * Math.sin(rad)],
      "swung 30 deg",
    );
  });
});
