import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { standingPerformanceState } from "../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { findHumanProp } from "./findHumanProp";

test("reads the declared prop at the subject's indexed slot", async () => {
  const { state } = await standingPerformanceState([prop("cup"), prop("saucer")]);
  assert.equal(findHumanProp(state, "cup"), state.props[0]);
  assert.equal(findHumanProp(state, "saucer"), state.props[1]);
  assert.equal(findHumanProp(state, "spoon"), undefined);
});

test("resolves the last declaration of a repeated subject at its first position", async () => {
  const first: IAutoMovieMotionHumanProp = prop("cup");
  const last: IAutoMovieMotionHumanProp = prop("cup");
  const { state } = await standingPerformanceState([first, prop("saucer"), last]);
  const found: IHumanPerformanceState["props"][number] | undefined = findHumanProp(state, "cup");
  assert.equal(state.props.length, 2);
  assert.equal(found, state.props[0]);
  assert.equal(found?.prop, last);
});

function prop(subject: string): IAutoMovieMotionHumanProp {
  return {
    subject,
    fixed: true,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
  };
}
