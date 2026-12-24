import assert from "node:assert/strict";

import type { IAutoMovieDressing, IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import { test } from "vitest";

import { prepareHumanGarmentTube } from "../../../internal/test/skin-rig/prepareHumanGarmentTube";
import { declareHumanUnderwear } from "./declareHumanUnderwear";

test("capture declares the selected lower and upper garments over the original skin rows", (): void => {
  const skin: IAutoMovieHumanPreparedSkin = prepareHumanGarmentTube();
  const dressing: IAutoMovieDressing = declareHumanUnderwear(skin, {
    top: "bra", bottom: "boxerBriefs", color: "#124155",
  });
  assert.equal(dressing.wearer.type, "surface");
  assert.equal(dressing.wearer.positions.length, skin.coordinates.length);
  assert.equal(dressing.wearer.accepts, undefined);
  assert.ok(dressing.wearer.vertices?.length);
  assert.deepEqual(dressing.layers.map((layer: IAutoMovieDressing.ILayer): string => layer.id), ["boxerBriefs", "bra"]);
  assert.ok(dressing.coverage?.regions.length);
  assert.doesNotThrow((): void => { structuredClone(dressing); });
});

test("a garment that is left out has nothing to cover", (): void => {
  const skin: IAutoMovieHumanPreparedSkin = prepareHumanGarmentTube();
  for (const [top, bottom, regions] of [
    ["bra", "briefs", ["chest", "pelvis"]], ["bra", "none", ["chest"]], ["none", "boxerBriefs", ["pelvis"]],
  ] as const)
    assert.deepEqual(declareHumanUnderwear(skin, { top, bottom, color: "#124155" }).coverage?.regions.map(({ name }) => name), regions);
});
