import assert from "node:assert/strict";
import { test } from "vitest";

import { publishedSize } from "../../../internal/authored-measures/publishedSize";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageSling as Sling } from "./AutoMovieArchetypeStageSling";

test("declares a taut hand sling with pouch at origin and grip beside release", () => {
  const cordDiameter = publishedSize(Sling.BANDS.shaftDiameter!);
  const part = Sling.part();
  assertObjectPart(part, {
    kg: Sling.REFERENCE.mass!,
    foot: -0.5 * cordDiameter,
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["grip", "pouch", "release"]);
  return readObjects({ sling: part }, ({ site }) => {
    assertTriple(site("sling", "pouch").at, [0, 0.5 * cordDiameter, 0], "pouch");
    assertTriple(site("sling", "pouch").out, [0, 1, 0], "pouch out");
    assert.ok(site("sling", "grip").at[0] > 0, "grip loop sits on +X");
    assert.ok(site("sling", "release").at[0] < 0, "release knot sits on -X");
  });
});

test("declares a yielding limp sling when cord matter is given", () => {
  const cordDiameter = publishedSize(Sling.BANDS.shaftDiameter!);
  const part = Sling.part({
    matter: {
      stretch: 1e4,
      bend: 1e-3,
      twist: 1e-3,
      damping: 0.1,
      source: "braided cord",
    },
  });
  assertObjectPart(part, {
    kg: Sling.REFERENCE.mass!,
    foot: -0.5 * cordDiameter,
    tolerance: 2e-3,
  });
  assert.ok("cord" in part.uses);
});
