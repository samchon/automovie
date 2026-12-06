import type { AutoMovieHumanoidBone, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { crawlUnder } from "./crawlUnder";

describe("crawlUnder", () => {
  test("places each palm so its wrist stands on the floor under its shoulder", () => {
    const shoulders: Partial<Record<AutoMovieHumanoidBone, IAutoMovieVector3>> = {
      leftUpperArm: { x: 0.18, y: 0.62, z: 0.55 },
      rightUpperArm: { x: -0.18, y: 0.6, z: 0.53 },
    };
    const under = crawlUnder({
      local: (bone: AutoMovieHumanoidBone): IAutoMovieVector3 => shoulders[bone]!,
      wrists: { left: { x: 0.01, y: 0.05, z: -0.06 }, right: { x: -0.02, y: 0.05, z: -0.04 } },
    });
    assert.deepEqual(under("left"), { x: 0.18 - 0.01, y: 0, z: 0.55 + 0.06 });
    assert.deepEqual(under("right"), { x: -0.18 + 0.02, y: 0, z: 0.53 + 0.04 });
  });
});
