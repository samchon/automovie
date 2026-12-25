import assert from "node:assert/strict";
import { test } from "vitest";

import { humanCanonicalBodyDigitRadii } from "./humanCanonicalBodyDigitRadii";

test("a finger with a girth of its own has it on the bone where a ring sits", (): void => {
  for (const sex of ["female", "male"] as const) {
    const usual: Readonly<Record<string, number>> = humanCanonicalBodyDigitRadii(sex, 190);
    const own: Readonly<Record<string, number>> = humanCanonicalBodyDigitRadii(sex, 190, { ringFingerGirth: 60, thumbGirth: 70 });
    for (const [bone, girth] of [["RingProximal", 60], ["ThumbProximal", 70]] as const)
      assert.ok(Math.abs(2000 * Math.PI * own[bone]! - girth) < 1e-9, bone);
    const share: number = own.RingProximal! / usual.RingProximal!;
    for (const bone of ["RingIntermediate", "RingDistal"]) assert.ok(Math.abs(own[bone]! - share * usual[bone]!) < 1e-12, bone);
    for (const bone of ["IndexProximal", "MiddleDistal", "LittleIntermediate"]) assert.equal(own[bone], usual[bone]);
  }
});
