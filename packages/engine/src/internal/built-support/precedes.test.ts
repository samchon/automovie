import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { ICandidate } from "./ICandidate";
import { precedes } from "./precedes";

function candidate(id: string, surface: boolean): ICandidate {
  return { id, surface, gap: 0 };
}

void test("prefers the lower key, then a surface, then the lower id", (): void => {
  assert.equal(precedes(candidate("b", false), candidate("a", true), 1, 2), true);
  assert.equal(precedes(candidate("a", true), candidate("b", false), 3, 2), false);
  assert.equal(precedes(candidate("z", true), candidate("a", false), 2, 2), true);
  assert.equal(precedes(candidate("a", false), candidate("z", true), 2, 2), false);
  assert.equal(precedes(candidate("a", true), candidate("b", true), 2, 2), true);
  assert.equal(precedes(candidate("b", true), candidate("a", true), 2, 2), false);
  assert.equal(precedes(candidate("a", true), candidate("a", true), 2, 2), false);
});
