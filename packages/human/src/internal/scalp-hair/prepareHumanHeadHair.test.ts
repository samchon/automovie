import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import type { IHumanHairPreparedSurface } from "./IHumanHairPreparedSurface";
import { prepareHumanHairSurface } from "./prepareHumanHairSurface";
import { prepareHumanHeadHair } from "./prepareHumanHeadHair";

test("no two people share a pattern of hair unless both state one seed", (): void => {
  const skin: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(
    createHumanTubeConstruction(1, { contact: false }),
  );
  const surface: IHumanHairPreparedSurface = prepareHumanHairSurface(skin);
  const cut = (revision: string, seed?: number): Float64Array => Float64Array.from(prepareHumanHeadHair(
    { ...skin, revision },
    { style: "crop", length: 10, density: 10, curl: "I", hairline: "round", color: "brown" },
    seed,
    surface,
  )!.strands.positions);
  assert.notDeepEqual(cut("one"), cut("another"));
  assert.deepEqual(cut("one", 5), cut("another", 5));
});
