import type { IAutoMovieSecondaryChain, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { secondaryPrepare } from "./secondaryPrepare";

describe("secondaryPrepare", () => {
  const props: IAutoMovieSecondaryChain.IProps = {
    root: { x: 0, y: 0, z: 0 },
    joints: [{ tip: { x: 0, y: -1, z: 0 }, frequency: 2, damping: 0.3, gravity: 0, radius: 0 }],
    anchor: (t: number): IAutoMovieTransform => ({
      translation: { x: Math.sin(7 * t), y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    }),
    start: 0,
    end: 1,
  };
  const tip = (chain: IAutoMovieSecondaryChain.IProps, t: number) => {
    const result = secondaryPrepare(chain);
    assert.ok(result.success);
    return result.value.sample(t).segments[0]!.tip;
  };

  test("spaces the carriage knots 1/240 s apart unless a step is given", () => {
    const t: number = 0.4013;
    assert.deepEqual(tip(props, t), tip({ ...props, step: 1 / 240 }, t));
    assert.notDeepEqual(tip(props, t), tip({ ...props, step: 0.25 }, t));
  });

  test("passes the chain's refusals through", () => {
    assert.deepEqual(secondaryPrepare({ ...props, step: -1 }), { success: false, reason: "the knot step must be positive" });
  });
});
