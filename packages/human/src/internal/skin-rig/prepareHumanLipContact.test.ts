import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { nclose } from "@automovie/config";

import { humanMouthContactAt } from "../head/mouth/humanMouthContactAt";
import { HUMAN_TEST_FACES } from "../test/skin-rig/HUMAN_TEST_FACES";
import { prepareHumanLipContact } from "./prepareHumanLipContact";

describe.each(Object.entries(HUMAN_TEST_FACES))("prepareHumanLipContact on a %s face", (_size, { mouth }): void => {
  test("bisects the two rims in any order of asking and keeps what it was given", (): void => {
    const { stomion, width }: typeof mouth = mouth;
    // Unsorted rims whose heights, in millimetres over the stomion, change along the mouth:
    // the upper one 4, 12, 8 and the lower one -4, -2, 4 at the left corner, centre and right corner.
    const row = (height: number, share: number): number[] =>
      [0.09, (stomion + height) / 1000, (share * width) / 1000];
    const positions: number[] = [
      ...row(12, 0), ...row(8, 1), ...row(4, -1),
      ...row(4, 1), ...row(-4, -1), ...row(-2, 0),
    ];
    const sides: Int8Array = Int8Array.of(1, 1, 1, -1, -1, -1);
    const contact: (z: number) => number = prepareHumanLipContact(positions, sides, mouth);
    positions.fill(0);
    sides.fill(0);

    // Halfway between the rims stand 0, 5 and 6. Past the corners the ends hold.
    const expected = (share: number): number =>
      share <= -1 ? 0 : share <= 0 ? 5 * (share + 1) : share <= 1 ? 5 + share : 6;
    for (const share of [1.25, -1.25, 0.5, -0.5, 0, -1, 1, -0.2, 0.75, -0.75, 0, 1.25]) {
      const height: number = contact(share * width);
      assert.ok(nclose(height, stomion + expected(share), 1e-12), `${height} mm at ${share} of the mouth`);
    }
  });

  test("a mouth without a cut keeps its construction line", (): void => {
    const contact: (z: number) => number = prepareHumanLipContact([0, 0, 0], Int8Array.of(0), mouth);
    for (const share of [-1, -0.4, 0, 0.7, 1])
      assert.equal(contact(share * mouth.width), humanMouthContactAt(mouth, share * mouth.width));
  });
});
