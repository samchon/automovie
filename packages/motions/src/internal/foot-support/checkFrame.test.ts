import { AutoMovieEngineViolationCollector } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { checkFrame } from "./checkFrame";

const endpoint = { axis: "from" } as Parameters<typeof checkFrame>[1];
const at = { x: 0, y: 0, z: 0 };

test("admits a unit rotation", () => {
  checkFrame(new AutoMovieEngineViolationCollector(), endpoint, { position: at, rotation: { x: 0, y: 0, z: 0, w: 1 } }, 1);
});

test("refuses a non-unit rotation as a base refusal on the endpoint's axis at its time", () => {
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    checkFrame(new AutoMovieEngineViolationCollector(), endpoint, { position: at, rotation: { x: 0, y: 0, z: 0, w: 2 } }, 1.5),
  );
  assert.equal(refusal?.kind, "base");
  assert.equal(refusal?.axis, "from");
  assert.equal(refusal?.value, 1.5);
});
