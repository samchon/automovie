import assert from "node:assert/strict";
import { test } from "vitest";

import { placeHumanTestFace } from "../test/appearance/placeHumanTestFace";
import { HUMAN_WRINKLE_ZONE } from "./HUMAN_WRINKLE_ZONE";
import type { IHumanFaceLandmarks } from "./IHumanFaceLandmarks";
import type { IHumanWrinkleCurve } from "./IHumanWrinkleCurve";
import { layHumanWrinkleCurves } from "./layHumanWrinkleCurves";

const FACES: Readonly<Record<string, IHumanFaceLandmarks>> = {
  narrow: placeHumanTestFace(0.9, 0.95, 1420),
  large: placeHumanTestFace(1.1, 1.05, 1857),
};

function zone(curves: readonly IHumanWrinkleCurve[], name: keyof typeof HUMAN_WRINKLE_ZONE): IHumanWrinkleCurve[] {
  return curves.filter((c: IHumanWrinkleCurve): boolean => c.zone === HUMAN_WRINKLE_ZONE[name]);
}

/** Mean place of a curve across the face. */
function middle(c: IHumanWrinkleCurve): number {
  let sum: number = 0;
  for (let i: number = 0; i < c.points.length; i += 2) sum += c.points[i]!;
  return (2 * sum) / c.points.length;
}

test.each(Object.entries(FACES))("every seed lays the lines of each zone on both sides of a %s face", (_name, face): void => {
  for (const seed of [0, 7, 4294967295]) {
    const curves: IHumanWrinkleCurve[] = layHumanWrinkleCurves(face, seed);
    // A zone that spans the midline has as many lines on one side as on the other.
    for (const name of ["glabella", "bunnyLines"] as const) {
      const [right, left] = [1, -1].map((side: number): number =>
        zone(curves, name).filter((c: IHumanWrinkleCurve): boolean => side * middle(c) > 0).length);
      assert.ok(right! > 0, name);
      assert.equal(right, left, name);
    }
    for (const [right, left] of [
      ["crowsFeetRight", "crowsFeetLeft"],
      ["nasolabialRight", "nasolabialLeft"],
      ["mouthCornerRight", "mouthCornerLeft"],
    ] as const) {
      assert.ok(zone(curves, right).length > 0 && zone(curves, left).length > 0, right);
      for (const c of zone(curves, right)) assert.ok(middle(c) > 0, right);
      for (const c of zone(curves, left)) assert.ok(middle(c) < 0, left);
    }
    assert.ok(curves.every((c: IHumanWrinkleCurve): boolean => c.depth > 0));
    // The frown's lines are the deepest.
    const deepest = (lines: readonly IHumanWrinkleCurve[]): number =>
      Math.max(...lines.map((c: IHumanWrinkleCurve): number => c.depth));
    assert.equal(deepest(zone(curves, "glabella")), deepest(curves));
    // The cheek rolls over its fold on the side away from the midline.
    for (const [name, side] of [["nasolabialRight", 1], ["nasolabialLeft", -1]] as const) {
      const fold: IHumanWrinkleCurve = zone(curves, name).find((c: IHumanWrinkleCurve): boolean => c.bulge > 0)!;
      assert.ok(fold.points.at(-1)! < fold.points[1]!);
      // Left of a downward line points to positive x.
      assert.equal(fold.bulgeSide, side);
    }
  }
});

test("a seed lays the same lines again, and another one lays others", (): void => {
  const face: IHumanFaceLandmarks = FACES.narrow!;
  assert.deepEqual(layHumanWrinkleCurves(face, 7), layHumanWrinkleCurves(face, 7));
  assert.notDeepEqual(layHumanWrinkleCurves(face, 7), layHumanWrinkleCurves(face, 8));
});
