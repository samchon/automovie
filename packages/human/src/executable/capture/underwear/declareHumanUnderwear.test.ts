import assert from "node:assert/strict";

import type { IAutoMovieDressing, IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import { test } from "vitest";

import { prepareHumanGarmentTube } from "../../../internal/test/skin-rig/prepareHumanGarmentTube";
import { declareHumanUnderwear } from "./declareHumanUnderwear";
import { fitHumanUnderwear } from "./fitHumanUnderwear";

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

test("the capture SDK reports every region with no eligible garment", (): void => {
  const skin: IAutoMovieHumanPreparedSkin = prepareHumanGarmentTube();
  assert.throws((): void => {
    fitHumanUnderwear(skin, { top: "none", bottom: "none", color: "#124155" });
  }, (error: unknown): boolean => error instanceof Error &&
    /chest: No layer .*pelvis: No layer/u.test(error.message) &&
    Array.isArray(error.cause) && error.cause.length === 2);
});
