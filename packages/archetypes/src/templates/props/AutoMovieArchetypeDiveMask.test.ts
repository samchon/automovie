import assert from "node:assert/strict";
import { test } from "vitest";

import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeDiveMask } from "./AutoMovieArchetypeDiveMask";

test("declares a diving mask centred on its lens at reference size and mass", () => {
  const part = AutoMovieArchetypeDiveMask.part();
  assertObjectPart(part, {
    kg: AutoMovieArchetypeDiveMask.REFERENCE.mass,
    foot: -0.5 * AutoMovieArchetypeDiveMask.REFERENCE.height,
    size: [undefined, AutoMovieArchetypeDiveMask.REFERENCE.height, undefined],
    tolerance: 2e-3,
  });
  assert.deepEqual(
    Object.keys(part.sites!).sort(),
    ["leftStrapMount", "nose", "rightStrapMount", "wear"],
  );
  return readObjects({ mask: part }, ({ site }) => {
    assertTriple(site("mask", "wear").out, [0, 0, -1], "wear out");
    assertTriple(site("mask", "nose").at, [0, -0.5 * AutoMovieArchetypeDiveMask.REFERENCE.height, AutoMovieArchetypeDiveMask.REFERENCE.noseReach], "nose");
  });
});

test("declares a yielding limp strap when strap matter is given", () => {
  const part = AutoMovieArchetypeDiveMask.part({
    matter: { stretch: 1e4, bend: 1e-3, twist: 1e-3, damping: 0.1, source: "silicone strap" },
  });
  assertObjectPart(part, {
    kg: AutoMovieArchetypeDiveMask.REFERENCE.mass,
    foot: -0.5 * AutoMovieArchetypeDiveMask.REFERENCE.height,
    tolerance: 2e-3,
  });
  const drawn = part.uses.drawn?.part;
  assert.ok(drawn?.type === "assembly" && "strap" in drawn.uses);
});

test("holds the strap outside a wider lens and seats the skirt behind it", () => {
  const mask = AutoMovieArchetypeDiveMask.part({
    width: 0.18, height: 0.092, lensDepth: 0.012, noseReach: 0.024,
    skirtDepth: 0.04, skirtThickness: 0.006, seatDepth: 0.032,
    strapHeight: 0.026, strapReach: 0.14, strapThickness: 0.004,
  });
  readObjects({ mask }, ({ site }) => {
    assertTriple(site("mask", "wear").at, [0, 0, -0.038], "seat behind the lens");
    assertTriple(site("mask", "nose").at, [0, -0.046, 0.024], "nose below lens");
    assertTriple(site("mask", "leftStrapMount").at, [0.092, 0, -0.026], "left buckle");
    assertTriple(site("mask", "rightStrapMount").at, [-0.092, 0, -0.026], "right buckle");
  });
  readPartPieces(mask, (extent) => {
    const lens = extent("lens");
    assertTriple([lens.x.size, lens.y.size, lens.z.size], [0.18, 0.092, 0.012], "lens");
    const skirt = extent("skirt-left");
    assertTriple([skirt.x.size, skirt.y.size, skirt.z.size], [0.006, 0.08, 0.04], "side skirt");
    assert.ok(Math.abs(skirt.z.high - lens.z.low) < 1e-7);
    const strap = extent("strap");
    assert.ok(Math.abs(strap.y.size - 0.026) < 1e-6);
    // The inside of the strap is 140 mm behind the mounts, with another 4 mm of rubber (plus 24-segment miter ~10 um).
    assert.ok(Math.abs(strap.z.low + 0.17) < 1e-4, `strap.z.low=${strap.z.low}`);
  });
});
