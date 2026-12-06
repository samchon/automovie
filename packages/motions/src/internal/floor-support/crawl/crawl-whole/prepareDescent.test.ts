import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareDescent } from "./prepareDescent";

describe("prepareDescent", () => {
  const posture: IAutoMovieMotionHumanPosture = { root: { x: 0, y: 1, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} };
  const seen: string[] = [];
  const down = {
    write: (base: IAutoMovieMotionHumanPosture, t: number, weight?: number): IAutoMovieMotionHumanPosture => {
      seen.push(`down ${t} ${weight}`);
      return base;
    },
    kneesTime: 0.5,
    handsTime: 1,
    end: 1.5,
  };
  const crawl = (base: IAutoMovieMotionHumanPosture, t: number): IAutoMovieMotionHumanPosture => {
    seen.push(`crawl ${t}`);
    return base;
  };

  test("writes the way down before the down cue and the crawl from it", () => {
    const write = prepareDescent(down, 1.5, null, crawl);
    seen.length = 0;
    for (const t of [0, 1.49, 1.5, 3]) write(posture, t);
    assert.deepEqual(seen, ["down 0 0", "down 1.49 0", "crawl 1.5", "crawl 3"]);
  });
});
