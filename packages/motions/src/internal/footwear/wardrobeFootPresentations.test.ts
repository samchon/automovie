import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IWardrobeFootPresentation } from "./IWardrobeFootPresentation";
import { wardrobeFootPresentations } from "./wardrobeFootPresentations";

describe("wardrobeFootPresentations", () => {
  test("orders ipsilateral knees tightened-first and contralateral knees extended-first around the Hyodo et al. mean", () => {
    const leftSame: IWardrobeFootPresentation[] = wardrobeFootPresentations("left", "left");
    const leftCross: IWardrobeFootPresentation[] = wardrobeFootPresentations("left", "right");
    const rightSame: IWardrobeFootPresentation[] = wardrobeFootPresentations("right", "right");
    const rightCross: IWardrobeFootPresentation[] = wardrobeFootPresentations("right", "left");

    assert.equal(leftSame.length, 6);
    assert.deepEqual(
      leftSame.map((p: IWardrobeFootPresentation): [number, number] => [p.knee, p.abduction]),
      [
        [78, 11],
        [78, 2],
        [87, 11],
        [87, 2],
        [69, 11],
        [69, 2],
      ],
    );
    assert.deepEqual(
      leftCross.map((p: IWardrobeFootPresentation): [number, number] => [p.knee, p.abduction]),
      [
        [69, 11],
        [69, 20],
        [78, 11],
        [78, 20],
        [87, 11],
        [87, 20],
      ],
    );
    assert.deepEqual(
      rightSame.map((p: IWardrobeFootPresentation): [number, number] => [p.knee, p.abduction]),
      [
        [77, 11],
        [77, 2],
        [86, 11],
        [86, 2],
        [68, 11],
        [68, 2],
      ],
    );
    assert.deepEqual(
      rightCross.map((p: IWardrobeFootPresentation): [number, number] => [p.knee, p.abduction]),
      [
        [68, 11],
        [68, 20],
        [77, 11],
        [77, 20],
        [86, 11],
        [86, 20],
      ],
    );
    for (const row of [...leftSame, ...leftCross, ...rightSame, ...rightCross])
      assert.equal(row.lean, "auto");
  });
});
