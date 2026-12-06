import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareArticulationInput } from "./prepareArticulationInput";

const affordance = (value: object): IAutoMovieAffordance => value as IAutoMovieAffordance;

const door = affordance({ id: "door", kind: "hinge", travel: 90 });
const handle = affordance({
  id: "handle",
  kind: "hinge",
  travel: 180,
  follows: { id: "door", type: "ratio", ratio: 2, reversible: true },
});

describe("prepareArticulationInput", (): void => {
  test("reads a joint's input through its follow chain to the free degree", (): void => {
    const read = prepareArticulationInput([door, handle], "handle");
    assert.deepEqual(read(90), { success: true, id: "door", travel: 45 });
    assert.deepEqual(read(0), { success: true, id: "door", travel: 0 });
  });

  test("an unknown or non-articulating id refuses every value as a bad reference", (): void => {
    const deck = affordance({ id: "deck", kind: "surface" });
    for (const id of ["missing", "deck"])
      assert.deepEqual(prepareArticulationInput([door, deck], id)(1), {
        success: false,
        kind: "reference",
        id,
        travel: 1,
      });
  });
});
