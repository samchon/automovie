import type { IAutoMovieMotionHumanCrawl, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { crawlCrawling } from "./crawlCrawling";

describe("crawlCrawling", () => {
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0.5, z: 0 },
    yaw: 0,
    pitch: 70,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const calls: { at: Readonly<Record<IAutoMovieMotionHumanCrawl.Limb, IAutoMovieVector3>>; level: number; back: number; lean: number }[] = [];
  const place = (x: number) => (t: number): IAutoMovieVector3 => ({ x, y: 0, z: t });
  const crawling = crawlCrawling({
    kneeling: (_posture, at, level, back, lean) => {
      calls.push({ at, level, back, lean });
      return posture;
    },
    places: { leftKnee: place(1), rightKnee: place(2), leftHand: place(3), rightHand: place(4) },
    speed: 0.25,
    cycles: 3,
    period: 1.2,
    downAt: 1.5,
  });

  test("travels the hips at the crawl's speed from the down cue for its cycles, then holds", () => {
    for (const [t, travel] of [
      [0, 0],
      [1.5, 0],
      [2.5, 0.25],
      [1.5 + 3 * 1.2, 0.25 * 3 * 1.2],
      [9, 0.25 * 3 * 1.2],
    ] as const) {
      calls.length = 0;
      crawling(posture, t);
      assert.ok(Math.abs(calls[0]!.level - travel) <= 1e-12, `${t}`);
      assert.equal(calls[0]!.back, 0);
      assert.equal(calls[0]!.lean, 1);
    }
  });

  test("kneels on every limb's trajectory at the same second", () => {
    calls.length = 0;
    crawling(posture, 2);
    assert.deepEqual(calls[0]!.at, {
      leftKnee: { x: 1, y: 0, z: 2 },
      rightKnee: { x: 2, y: 0, z: 2 },
      leftHand: { x: 3, y: 0, z: 2 },
      rightHand: { x: 4, y: 0, z: 2 },
    });
  });
});
