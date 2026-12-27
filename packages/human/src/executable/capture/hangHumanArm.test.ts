import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { hangHumanArm } from "./hangHumanArm";

/** Breadth of a waist, the radius of the arm beside it, and how far the shoulder joint lies aside of the middle and over the waist, mm. */
interface IWaist {
  readonly waistBreadth: number;
  readonly radius: number;
  readonly aside: number;
  readonly under: number;
}

/** An average woman and a man of 200 kg. */
const WOMAN: IWaist = { waistBreadth: 268, radius: 40, aside: 162, under: 229 };
const MAN: IWaist = { waistBreadth: 560, radius: 65, aside: 186, under: 226 };

/** The angle of an arm that is as round at the wrist as at the shoulder. */
function hang({ waistBreadth, radius, aside, under }: IWaist, hipBreadth: number): number {
  const round: number = 2 * Math.PI * radius;
  return hangHumanArm({
    waistBreadth, waistHeight: 1000, hipBreadth, buttockHeight: 800, acromialHeight: 1000 + under + 40, upperArmLength: 330, forearmLength: 260,
    upperArmCircumference: round, elbowCircumference: round, wristCircumference: round,
  }, { height: 1000 + under, aside });
}

test("the arms hang at the least angle that clears the waist and the hip", (): void => {
  const degrees = (out: number, down: number): number => AutoMovieGeometryMath.atan2(out, down) * 180 / Math.PI;
  for (const [read, expected] of [
    // Beside the waist: 3 degrees for her and 35 for him.
    [hang(WOMAN, 0), degrees(134 + 40 - 162, 229)],
    [hang(MAN, 0), degrees(280 + 65 - 186, 226)],
    // Beside a hip that stands out farther.
    [hang(WOMAN, 400), degrees(200 + 40 - 162, 429)],
    // Straight down beside a slender trunk.
    [hang({ ...WOMAN, waistBreadth: 200 }, 200), 0],
  ] as const)
    assert.ok(nclose(read, expected, 1e-9), `${read} instead of ${expected}`);
});

test("the arm is as round beside the trunk as its girth there", (): void => {
  const read = (buttockHeight: number): number => hangHumanArm({
    waistBreadth: 2, waistHeight: buttockHeight, hipBreadth: 2, buttockHeight, acromialHeight: 1200, upperArmLength: 300, forearmLength: 200,
    upperArmCircumference: 80 * Math.PI, elbowCircumference: 60 * Math.PI, wristCircumference: 40 * Math.PI,
  }, { height: buttockHeight + 100, aside: 0 });
  // The shoulder joint stands 100 over the hip, so the tangent tells the radius and a half breadth of 1.
  const radii: readonly number[] = [1100, 900, 800, 600].map((height) => 100 * AutoMovieGeometryMath.tan(read(height) * Math.PI / 180) - 1);
  for (const [i, radius] of [40, 30, 25, 20].entries()) assert.ok(nclose(radii[i]!, radius, 1e-9), `${radii[i]} instead of ${radius}`);
});
