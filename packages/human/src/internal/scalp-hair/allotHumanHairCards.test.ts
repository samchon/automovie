import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_HAIR_BASE } from "./HUMAN_HAIR_BASE";
import { allotHumanHairCards } from "./allotHumanHairCards";

type ICards = ReturnType<typeof allotHumanHairCards>;

/** Segments of 1,601 cards of 19 steps. */
const BUDGET: number = 30419;

test("every straight length spends one budget, on narrower and more cards when shorter", (): void => {
  const cuts: ICards[] = [5, 18, 40, 90, 300].map((length: number): ICards => allotHumanHairCards({ curl: "I", length }));
  cuts.forEach((cut: ICards, i: number): void => {
    const segments: number = cut.count * cut.steps + cut.base.count * HUMAN_HAIR_BASE.steps;
    assert.ok(segments <= BUDGET && segments > BUDGET - cut.steps);
    if (i === 0) return;
    const shorter: ICards = cuts[i - 1]!;
    assert.ok(shorter.width <= cut.width && shorter.steps <= cut.steps);
    assert.ok(shorter.count > cut.count || shorter.steps === cut.steps);
  });
  // A card is never wider than it is long, so it shows a direction.
  assert.ok(cuts[0]!.width < 0.005);
});

test("the flat layer covers the scalp several times and a long tight curl keeps its cards", (): void => {
  // Skin under the hair of an adult, about 600 to 700 square centimetres.
  for (const length of [18, 60, 300]) {
    const { base }: ICards = allotHumanHairCards({ curl: "I", length });
    assert.ok(base.count * base.width * Math.min(HUMAN_HAIR_BASE.length, length / 1000) > 3 * 0.065);
  }
  assert.ok(allotHumanHairCards({ curl: "IV", length: 600 }).count >= 1000);
  assert.throws((): unknown => allotHumanHairCards({ curl: "VI", length: 60 }), /no helix/u);
});
