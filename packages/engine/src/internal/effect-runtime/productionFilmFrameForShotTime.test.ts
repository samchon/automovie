import type { IAutoMovieFilmTimelineSegment } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { productionFilmFrameForShotTime } from "./productionFilmFrameForShotTime";

function segment(shot: string, sourceInFrame: number, sourceOutFrame: number, startFrame: number): IAutoMovieFilmTimelineSegment {
  return {
    shot,
    sourceInFrame,
    sourceOutFrame,
    startFrame,
    endFrame: startFrame + sourceOutFrame - sourceInFrame,
    headHandleFrames: 0,
    tailHandleFrames: 0,
    transitionIn: { kind: "cut" },
    transitionOut: { kind: "cut" },
  };
}

// Shot "a" frames 10..20 open the film; shot "b" frames 0..5 follow; "a" frames 30..40 return.
const TIMELINE = { fps: 10, segments: [segment("a", 10, 20, 0), segment("b", 0, 5, 10), segment("a", 30, 40, 15)] };

describe("productionFilmFrameForShotTime", () => {
  test("maps a shot second through its one covering segment", () => {
    // 1.25 s is source frame 12, two frames into the first segment.
    assert.equal(productionFilmFrameForShotTime({ timeline: TIMELINE, shot: "a", time: 1.25 }), 2);
    assert.equal(productionFilmFrameForShotTime({ timeline: TIMELINE, shot: "a", time: 3 }), 15);
    assert.equal(productionFilmFrameForShotTime({ timeline: TIMELINE, shot: "b", time: 0.4 }), 14);
  });

  test("reads the frame whose start is at or before the time", () => {
    assert.equal(productionFilmFrameForShotTime({ timeline: TIMELINE, shot: "a", time: 1.0999 }), 0);
    assert.equal(productionFilmFrameForShotTime({ timeline: TIMELINE, shot: "a", time: 1.1 }), 1);
  });

  test("finds no frame before zero, outside every segment or for another shot", () => {
    assert.equal(productionFilmFrameForShotTime({ timeline: TIMELINE, shot: "a", time: -0.1 }), null);
    assert.equal(productionFilmFrameForShotTime({ timeline: TIMELINE, shot: "a", time: 2.5 }), null);
    assert.equal(productionFilmFrameForShotTime({ timeline: TIMELINE, shot: "c", time: 1.25 }), null);
  });

  test("finds no frame where two segments of the shot cover it", () => {
    const doubled = { fps: 10, segments: [segment("a", 0, 10, 0), segment("a", 5, 15, 10)] };
    assert.equal(productionFilmFrameForShotTime({ timeline: doubled, shot: "a", time: 0.7 }), null);
    assert.equal(productionFilmFrameForShotTime({ timeline: doubled, shot: "a", time: 0.2 }), 2);
  });
});
