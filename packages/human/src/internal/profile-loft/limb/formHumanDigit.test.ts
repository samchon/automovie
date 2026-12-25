import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_FINGER_FORMS } from "./HUMAN_FINGER_FORMS";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { formHumanDigit } from "./formHumanDigit";

const SHARED: IHumanLimbForm = {
  stations: [
    { place: 1, girth: { handCircumference: 0.3 }, ratio: 0.8, square: 0.02, side: 0, front: -0.1 },
    { place: 2, girth: { handCircumference: 0.2 }, ratio: 0.9, square: 0.02, side: 0, front: 0 },
  ],
  swellings: { pad: { place: 1.5, direction: 270, height: 0.1, above: 0.2, below: 0.2, width: 50 } },
  reach: { from: 0.5, root: 0.8, to: 3, depth: 0.1 },
};
const DIGIT = { joints: ["a", "b"], roll: 5, tip: { along: 1, side: 0, front: 0 }, nail: { from: 0.4, to: 0.9, breadth: 0.7 } } as const;

const rows = (forms: Readonly<Record<string, IHumanDigitForm>>): IHumanDigitForm[] => Object.values(forms).slice(1);

test("the traits of a digit scale the shared skin and leave the rest as it is", (): void => {
  const { skin, ...rest }: IHumanDigitForm = formHumanDigit(SHARED, { ...DIGIT, girth: 0.5, ratio: 2, front: 0.3 });
  assert.deepEqual(rest, DIGIT);
  assert.deepEqual(skin.swellings, SHARED.swellings);
  assert.deepEqual(skin.stations.map(({ girth }) => girth.handCircumference), [0.15, 0.1]);
  assert.deepEqual(skin.stations.map(({ ratio }) => ratio), [1.6, 1.8]);
  assert.deepEqual(skin.stations.map(({ front }) => front), [-0.1 + 0.3, 0.3]);
});

test("a digit without traits of its own has the shared skin", (): void => {
  assert.deepEqual(formHumanDigit(SHARED, { ...DIGIT, girth: 1 }).skin, SHARED);
});

describe.each([["fingers", HUMAN_FINGER_FORMS], ["toes", HUMAN_TOE_FORMS]] as const)("the four long %s", (_, forms): void => {
  test("share one set of swellings and places", (): void => {
    const [first, ...others]: IHumanDigitForm[] = rows(forms);
    assert.equal(others.length, 3);
    for (const { skin } of others) {
      assert.deepEqual(skin.swellings, first!.skin.swellings);
      assert.deepEqual(skin.stations.map(({ place }) => place), first!.skin.stations.map(({ place }) => place));
    }
  });
});
