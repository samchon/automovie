import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { captureRefusal } from "../../../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanPhases } from "../../../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanBeneath } from "../../../reference-frames/prepareHumanBeneath";
import { admitKeys } from "./admitKeys";

async function fixture() {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {}, { base: { kind: "standing" } });
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "reach", length: 0.5, fixed: true },
      { name: "press", length: 0.5, fixed: true },
      { name: "lift", length: 0.5, fixed: true },
    ],
  });
  return { context, phases, beneath: prepareHumanBeneath(context) };
}

describe("admitKeys", () => {
  test("keeps keys at increasing phase seconds with their stop and event", async () => {
    const { context, phases, beneath } = await fixture();
    const keys = admitKeys(
      context,
      { phases, side: "right", keys: [{ time: "press", digits: [] }, { time: "lift", digits: [], stop: true, event: "up" }] },
      [],
      beneath,
      0,
      phases.end,
    );
    assert.deepEqual(keys, [
      { time: phases.time("press"), stop: false, digits: [] },
      { time: phases.time("lift"), stop: true, digits: [], event: "up" },
    ]);
  });

  test("refuses a key out of order or before the start, and a return not after the last key", async () => {
    const { context, phases, beneath } = await fixture();
    const backward = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      admitKeys(context, { phases, side: "right", keys: [{ time: "lift", digits: [] }, { time: "press", digits: [] }] }, [], beneath, 0, undefined),
    );
    assert.equal(backward?.axis, "keys[1].time");
    const early = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      admitKeys(context, { phases, side: "right", keys: [{ time: "press", digits: [] }] }, [], beneath, phases.time("lift"), undefined),
    );
    assert.equal(early?.axis, "keys[0].time");
    const back = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      admitKeys(context, { phases, side: "right", keys: [{ time: "lift", digits: [] }] }, [], beneath, 0, phases.time("press")),
    );
    assert.equal(back?.axis, "back");
  });
});
