import assert from "node:assert/strict";
import { test } from "vitest";

import { bindHumanTube } from "../../../internal/test/skin-rig/bindHumanTube";
import { declareHumanUnderwear } from "./declareHumanUnderwear";

test("the cut needs indexed skin even when all wearer coordinates are present", (): void => {
  const { skin } = bindHumanTube(false);
  const unindexed = { ...skin, bodyMesh: { ...skin.bodyMesh, indices: null } };
  assert.throws(() => declareHumanUnderwear(unindexed, {
    top: "bra", bottom: "boxerBriefs", color: "#124155",
  }), /Expected indexed wearer surface/u);
});
