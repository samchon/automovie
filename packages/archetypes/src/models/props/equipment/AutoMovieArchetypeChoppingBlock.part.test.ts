import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { assertStacks } from "../../../internal/test/equipment-parts/assertStacks";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeChoppingBlock } from "./AutoMovieArchetypeChoppingBlock";

// The bark of high detail stands unevenly, so its width is read at low detail below.
test("stands the reference chopping block at its height and mass", () =>
  assertObjectPart(AutoMovieArchetypeChoppingBlock.part(), { kg: 35, size: [undefined, 0.55, undefined] }));

test("carries a second block on the face of the first chopping block", () =>
  assertStacks(AutoMovieArchetypeChoppingBlock.part(), 0.55));

test("draws the sizes of a chopping block", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeChoppingBlock.part(drawn), {
    radius: { band: trialBand(0.15, 0.3), read: ({ extent }) => extent.max.x },
    height: { band: trialBand(0.3, 0.6), read: ({ site }) => site("top")[1] },
  }));

test("weighs a chopping block of the reference size as pine", () =>
  readObjects({ same: AutoMovieArchetypeChoppingBlock.part({ height: 0.55 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 35) <= 0.35, `${mass} kg`);
  }));
