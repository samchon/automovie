import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionMovementHitch,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionCompiler } from "../index";
import { horseSubject } from "../internal/test/motions/leggedSubject";

const RING: IAutoMovieMotionFrameTargetWorld = {
  type: "world",
  transform: {
    position: { x: 0.4, y: 1.4, z: 0.8 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

describe("AutoMovieMotionCompiler.leggedSpans", (): void => {
  /**
   * A span lasts its seconds or ends a wait after a film second, so a slide's
   * stop anchors the lying still however long the drop before it took.
   */
  test("lays each key at its share of its span", (): void => {
    const horse = horseSubject();
    const times = (start: number): number[] =>
      AutoMovieMotionCompiler.leggedSpans({
        ...horse,
        start,
        spans: [
          { type: "length", seconds: 0.5 },
          { type: "after", at: 4, wait: 0.5 },
          { type: "length", seconds: 1 },
        ],
        keys: [
          { span: 0, share: 0, posture: "stand" },
          { span: 0, share: 1, posture: "lieLeft", stop: true },
          { span: 1, share: 1, posture: "lieLeft", stop: true },
          { span: 2, share: 0.5, posture: "lie" },
          { span: 2, share: 1, posture: "stand", stop: true },
        ],
      }).keys.map(({ time }) => time);
    // From 1 s: the drop to 1.5, still until 4 + 0.5, then 1 s of rise.
    assert.deepEqual(times(1), [1, 1.5, 4.5, 5, 5.5]);
    // A later start lengthens nothing but the drop's place.
    assert.deepEqual(times(2), [2, 2.5, 4.5, 5, 5.5]);
  });
});

describe("AutoMovieMotionCompiler.hitch", (): void => {
  test("lays the passes one after another from the start, each a pass long", (): void => {
    const passes: IAutoMovieMotionMovementHitch["passes"] = AutoMovieMotionCompiler.hitch({
      id: "lead",
      radius: 0.008,
      length: 4,
      from: RING,
      to: RING,
      between: 0.7,
      start: 2,
      pass: 0.5,
      passes: [
        { carry: "end", past: "anchor", way: "through" },
        { carry: "end", past: "strands", way: "across" },
        { carry: "bight", past: "loop", way: "through" },
      ],
    }).passes;
    assert.deepEqual(
      passes.map(({ start, end, carry, past, way }) => [start, end, `${carry} ${past} ${way}`]),
      [
        [2, 2.5, "end anchor through"],
        [2.5, 3, "end strands across"],
        [3, 3.5, "bight loop through"],
      ],
    );
  });
});
