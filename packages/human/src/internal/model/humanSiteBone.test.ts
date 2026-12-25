import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMANOID_SURFACE_REGION_LIST } from "../humanoid-rom/HUMANOID_SURFACE_REGION_LIST";
import { humanSiteBone } from "./humanSiteBone";

test("each site is carried by one bone of its side, and another name by none", (): void => {
  for (const { region, definition } of HUMANOID_SURFACE_REGION_LIST)
    assert.equal(humanSiteBone(region), definition.station.bone, region);
  for (const [site, bone] of [
    ["seat", "hips"], ["back", "chest"], ["palmLeft", "leftHand"], ["palmBearingRight", "rightHand"],
    ["gripRight", "rightHand"], ["fistLeft", "leftHand"], ["heelLeft", "leftFoot"], ["ballRight", "rightFoot"],
    ["soleLeft", "leftFoot"], ["instepRight", "rightFoot"], ["toeLeft", "leftToes"],
    ["thumbPadLeft", "leftThumbDistal"], ["littleTipRight", "rightLittleDistal"],
  ] as const) assert.equal(humanSiteBone(site), bone, site);
  for (const site of ["", "palm", "seatLeft", "crownRight", "leftPalm", "constructor", "thumbLeft"])
    assert.equal(humanSiteBone(site), null, site);
});
