import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { RUN_GAITS } from "./RUN_GAITS";
import { runGait } from "./runGait";

test("runs each pace's own gait", () => {
  assert.equal(runGait("jog"), RUN_GAITS.jog);
  assert.equal(runGait("sprint"), RUN_GAITS.sprint);
  assert.equal(runGait("run"), RUN_GAITS.run);
});
