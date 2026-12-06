import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { WALK_LEG_RISE_REACHED } from "./WALK_LEG_RISE_REACHED";
import { prepareWalkLegRiseReachBracket } from "./prepareWalkLegRiseReachBracket";

test("bisects to the reachable side of the boundary within its resolution", () => {
  const low: number = prepareWalkLegRiseReachBracket(0, 1, (pitch: number): boolean => pitch > 0.3);
  assert.ok(low <= 0.3);
  assert.ok(0.3 - low <= WALK_LEG_RISE_REACHED);
});

test("keeps a bracket already within its resolution", () => {
  assert.equal(prepareWalkLegRiseReachBracket(0.2, 0.2 + WALK_LEG_RISE_REACHED / 2, (): boolean => true), 0.2);
});
