import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanLimbForm } from "./IHumanLimbForm";
import { padHumanStation } from "./padHumanStation";

const KNEE: IHumanLimbForm.IStation = {
  place: 1, girth: { kneeCircumference: 1 }, usual: 0.22, ratio: 1.16, square: 0, side: 0.02, front: -0.13,
};

/** Half breadth, front and back of a section in millimetres, and the way of its middle to the side. */
function lay({ ratio, front, side }: IHumanLimbForm.IStation, girth: number): readonly [beside: number, before: number, behind: number, side: number] {
  const radius: number = girth / (2 * Math.PI);
  const depth: number = 2 * ratio / (1 + ratio);
  return [2 / (1 + ratio) * radius, (depth + front) * radius, (depth - front) * radius, side * radius];
}

describe("padHumanStation", () => {
  test("leaves a person of the usual girth as the form states it", () => {
    const { ratio, front, side } = padHumanStation(KNEE, { kneeCircumference: 374, stature: 1700 });
    assert.ok(Math.abs(ratio - KNEE.ratio) < 1e-12 && Math.abs(front - KNEE.front) < 1e-12 && Math.abs(side - KNEE.side) < 1e-12);
  });

  test("lays more flesh beside and behind the bones, little before them, and keeps the girth", () => {
    const girth: number = 374 + 2 * Math.PI * 20;
    const usual = lay(KNEE, 374);
    const padded = lay(padHumanStation(KNEE, { kneeCircumference: girth, stature: 1700 }), girth);
    const [beside, before, behind, side]: number[] = padded.map((size, i) => size - usual[i]!);
    assert.ok(Math.abs(before! - 6) < 1e-9, `before ${before}`);
    assert.ok(Math.abs(beside! - 74 / 3) < 1e-9, `beside ${beside}`);
    assert.ok(Math.abs(behind! - 74 / 3) < 1e-9, `behind ${behind}`);
    assert.ok(Math.abs(side!) < 1e-9, `to the side ${side}`);
  });

  test("lays the flesh the more evenly the farther it is over the kneecap", () => {
    const girth: number = 374 + 2 * Math.PI * 20;
    // At the upper border of the bone, half way up to the middle of the thigh, and there.
    const fronts: number[] = [0.957, 0.7435, 0.53].map((place) =>
      lay(padHumanStation({ ...KNEE, place }, { kneeCircumference: girth, stature: 1700 }), girth)[1] - lay(KNEE, 374)[1]);
    assert.ok([6, 13, 20].every((asked, i) => Math.abs(fronts[i]! - asked) < 1e-9), `${fronts}`);
  });

  test("gives a section the proportion of the person's sex", () => {
    const { usual: _, ...plain } = KNEE;
    const ratios: number[] = (["female", "male"] as const).map((sex) =>
      padHumanStation({ ...plain, sex: { female: 0.9, male: 1.1 } }, { kneeCircumference: 374, stature: 1700, sex }).ratio / KNEE.ratio);
    assert.ok(Math.abs(ratios[0]! - 0.9) < 1e-12 && Math.abs(ratios[1]! - 1.1) < 1e-12, `${ratios}`);
  });

  test("leaves a station that states no usual girth", () => {
    const { usual: _, ...plain } = KNEE;
    assert.equal(padHumanStation(plain, { kneeCircumference: 600, stature: 1700 }), plain);
  });
});
