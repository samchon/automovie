import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { timeStaging } from "../test/trial/timeStaging";
import { nameSecond } from "./nameSecond";

const stage = (middle: number, end: number): ITimed =>
  timeStaging({
    ...TRIAL_SETTING, id: "named", end: atMoment("end"), bodies: [],
    statements: [momentAt("begin", 0), momentAt("middle", middle), momentAt("end", end)],
  });

describe("The name of a second", (): void => {
  const [slow, fast]: readonly ITimed[] = [stage(2, 8), stage(1, 3)];

  test("a moment has one name in every tempo", (): void => {
    for (const [one, other] of [[0, 0], [2, 1], [8, 3]] as const) assert.equal(nameSecond(slow!, one), nameSecond(fast!, other));
  });

  test("a second between two moments is named by its share of the time between them", (): void => {
    assert.equal(nameSecond(slow!, 3.5), nameSecond(fast!, 1.5));
    assert.notEqual(nameSecond(slow!, 3.5), nameSecond(slow!, 5));
  });

  test("different seconds of one staging have different names", (): void => {
    assert.equal(new Set([0, 1, 2, 3.5, 5, 8, 9].map((second) => nameSecond(slow!, second))).size, 7);
  });
});
