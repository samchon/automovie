import type {
  IAutoMovieCrowdAgent,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionInterval,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { STEP } from "./human-crowd/STEP";
import { sampleCrowdTrajectories } from "./sampleCrowdTrajectories";

type IReader = Pick<IAutoMovieCrowdAgent.ITrajectory, "at">;

/** The manoeuvre's waypoint stride: every half second on the 24 Hz grid. */
const STRIDE: number = 12;

describe("sampleCrowdTrajectories", () => {
  test("reads each retained second across the whole group before advancing", () => {
    const { paths, reads } = recordingPaths(2);
    assert.deepEqual(sampleCrowdTrajectories(paths, { start: 2, end: 2.875 }, 0.25, 2), [
      [
        { time: 2, x: 1, y: 0, z: 0 },
        { time: 2.5, x: 1, y: 0, z: 0.5 },
        { time: 2.875, x: 1, y: 0, z: 0.875 },
      ],
      [
        { time: 2, x: 2, y: 0, z: 0 },
        { time: 2.5, x: 2, y: 0, z: 0.5 },
        { time: 2.875, x: 2, y: 0, z: 0.875 },
      ],
    ]);
    assert.deepEqual(reads, [
      [1, 2], [2, 2], [1, 2.5], [2, 2.5], [1, 2.875], [2, 2.875],
    ]);
  });

  test("keeps exactly the dense samples whose grid index the stride selects", () => {
    const intervals: readonly IAutoMovieMotionInterval[] = [
      // The station witness's interval, from rest.
      { start: 0, end: 7 },
      // A nonzero start whose last index the stride selects.
      { start: 1.3, end: 1.3 + 13 / 24 },
      // A short tail clamped between two kept indices.
      { start: 0.4, end: 0.4 + 15.5 / 24 },
      // A tail shorter than one step.
      { start: 2, end: 2.01 },
    ];
    for (const interval of intervals) {
      const { paths } = recordingPaths(3);
      const dense: IAutoMovieMotionHumanFormation.ISample[][] = sampleCrowdTrajectories(paths, interval, STEP, 1);
      assert.deepEqual(
        sampleCrowdTrajectories(paths, interval, STEP, STRIDE),
        dense.map((samples) => samples.filter((_, k: number): boolean => k % STRIDE === 0)),
        `${interval.start} to ${interval.end} s`,
      );
    }
  });

  test("includes a clamped tail only when its grid index is selected", () => {
    const { paths } = recordingPaths(1);
    const interval: IAutoMovieMotionInterval = { start: 2, end: 2.625 };
    assert.deepEqual(
      sampleCrowdTrajectories(paths, interval, 0.25, 1)[0]!.map(({ time }) => time),
      [2, 2.25, 2.5, 2.625],
    );
    assert.deepEqual(
      sampleCrowdTrajectories(paths, interval, 0.25, 2)[0]!.map(({ time }) => time),
      [2, 2.5],
    );
    assert.deepEqual(
      sampleCrowdTrajectories(paths, interval, 0.25, 3)[0]!.map(({ time }) => time),
      [2, 2.625],
    );
  });

  test("projects only the retained seconds of two leaders over seven seconds", () => {
    // 7 s at 24 Hz is 169 grid seconds, of which every twelfth, 15, is kept.
    const { paths, reads } = recordingPaths(2);
    sampleCrowdTrajectories(paths, { start: 0, end: 7 }, STEP, STRIDE);
    assert.equal(reads.length, 2 * 15);
    assert.equal(new Set(reads.map(([, time]) => time)).size, 15);

    // The former consumer sampled every grid second and filtered afterwards:
    // 2 × 169 projections, which the bound above refuses.
    const dense = recordingPaths(2);
    sampleCrowdTrajectories(dense.paths, { start: 0, end: 7 }, STEP, 1);
    assert.equal(dense.reads.length, 2 * 169);
    assert.notEqual(dense.reads.length, reads.length);
  });
});

/** Straight paths that record each agent and second they are read at. */
function recordingPaths(count: number): { paths: IReader[]; reads: [number, number][] } {
  const reads: [number, number][] = [];
  const paths: IReader[] = Array.from({ length: count }, (_, i: number): IReader => ({
    at(time: number): IAutoMovieCrowdAgent.ITrajectorySample {
      reads.push([i + 1, time]);
      return {
        position: { x: i + 1, y: 0, z: time - 2 },
        velocity: { x: 0, y: 0, z: 1 },
      };
    },
  }));
  return { paths, reads };
}
