import type { IAutoMovieHumanHairDesign, IAutoMovieHumanHairLock, IAutoMovieHumanScalpHair } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { settleHumanHairDesign } from "../hair-style/settleHumanHairDesign";
import { HUMAN_NAMED_HAIR } from "./HUMAN_NAMED_HAIR";
import { styleHumanHair } from "./styleHumanHair";

const HAIR: IAutoMovieHumanScalpHair = { style: "bob", length: 200, curl: "I", hairline: "round", color: "black" };

test("a named cut is a design like any other", (): void => {
  for (const [name, design] of Object.entries(HUMAN_NAMED_HAIR)) {
    const findings: Parameters<typeof settleHumanHairDesign>[1] = [];
    settleHumanHairDesign(design, findings);
    assert.deepEqual(findings, [], name);
  }
  assert.equal(styleHumanHair({ ...HAIR, style: HUMAN_NAMED_HAIR.short }), HUMAN_NAMED_HAIR.short);
  assert.equal(styleHumanHair(HAIR), HUMAN_NAMED_HAIR.bob);
});

test("a crop stands, lies and then falls from a part as it grows, all of one length", (): void => {
  const crop = (length: number): IAutoMovieHumanHairDesign => styleHumanHair({ ...HAIR, style: "crop", length });
  assert.equal(crop(30), HUMAN_NAMED_HAIR.standingCrop);
  assert.equal(crop(31), HUMAN_NAMED_HAIR.lyingCrop);
  assert.equal(crop(47), HUMAN_NAMED_HAIR.lyingCrop);
  assert.equal(crop(60), HUMAN_NAMED_HAIR.fallingCrop);
  for (const length of [18, 60])
    assert.ok(crop(length).locks.every((lock: IAutoMovieHumanHairLock): boolean => lock.length === 1), `${length}`);
});

test("the height over the crown lifts every lock that falls from a part", (): void => {
  const lifted: IAutoMovieHumanHairDesign = styleHumanHair({ ...HAIR, lift: 32 });
  lifted.locks.forEach(({ path }: IAutoMovieHumanHairLock, i: number): void =>
    path.forEach(({ off }, k: number): void =>
      assert.equal(off, 2 * HUMAN_NAMED_HAIR.bob.locks[i]!.path[k]!.off)));
  assert.equal(styleHumanHair({ ...HAIR, style: "short", lift: 32 }), HUMAN_NAMED_HAIR.short);
});
