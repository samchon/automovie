import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHipsOf } from "./crawl-down/prepareHipsOf";
import { prepareCrawlRootForHips } from "./prepareCrawlRootForHips";

describe("prepareCrawlRootForHips", () => {
  test("places the root so the tilted posture's hip joints' middle lands at the place asked for", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rootFor = prepareCrawlRootForHips(body);
    const hipsOf = prepareHipsOf(body);
    for (const [yaw, pitch, roll] of [[0, 0, 0], [30, 70, 0], [-120, 85, 8]] as const) {
      const tilted: IAutoMovieMotionHumanPosture = {
        root: { x: 9, y: 9, z: 9 },
        yaw,
        pitch,
        roll,
        joints: { hips: [0, 0, 6] },
        limbs: {},
      };
      const place: IAutoMovieVector3 = { x: 0.3, y: 0.55, z: -0.2 };
      const root: IAutoMovieVector3 = rootFor(tilted, place);
      assert.ok(AutoMovieEngineVector3.distance(hipsOf({ ...tilted, root }), place) <= 1e-12, `${yaw}, ${pitch}`);
    }
  });
});
