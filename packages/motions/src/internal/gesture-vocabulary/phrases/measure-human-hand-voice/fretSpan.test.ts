import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import type { IAssignment } from "./IAssignment";
import { fretSpan } from "./fretSpan";

describe("fretSpan", () => {
  test("measures the highest less the lowest stopped fret", () => {
    assert.equal(fretSpan([stop(3), stop(7), stop(5)]), 4);
  });

  test("ignores open strings and notes without a fret", () => {
    assert.equal(fretSpan([stop(0), stop(undefined), stop(2), stop(5)]), 3);
  });

  test("spans nothing with fewer than two stopped frets", () => {
    assert.equal(fretSpan([]), 0);
    assert.equal(fretSpan([stop(9), stop(0)]), 0);
  });
});

function stop(fret: number | undefined): IAssignment {
  return {
    index: 0,
    pitch: 60,
    finger: 1,
    at: 0,
    release: 1,
    side: "left",
    site: "string",
    ...(fret === undefined ? {} : { fret }),
  };
}
