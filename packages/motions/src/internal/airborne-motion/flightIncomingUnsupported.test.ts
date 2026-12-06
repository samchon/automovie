import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { flightIncomingUnsupported } from "./flightIncomingUnsupported";

test("refuses the base at the splice's second", () => {
  const refused: AutoMovieMotionHumanRefusal = flightIncomingUnsupported(2.5);
  assert.ok(refused instanceof AutoMovieMotionHumanRefusal);
  assert.equal(refused.kind, "base");
  assert.equal(refused.axis, "time");
  assert.equal(refused.value, 2.5);
  assert.equal(refused.fix, "end an incoming motion at the splice, or use the occurrence entry");
});
