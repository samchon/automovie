import type { IAutoMovieCrowdAgent } from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";

import { sampleCrowdTrajectories } from "./sampleCrowdTrajectories";

type IReader = Pick<IAutoMovieCrowdAgent.ITrajectory, "at">;

describe("sampleCrowdTrajectories", () => {
  it("reads each retained second across the whole group before advancing", () => {
    const reads: [number, number][] = [];
    const paths: readonly IReader[] = [1, 2].map((agent: number): IReader => ({
      at(time: number): IAutoMovieCrowdAgent.ITrajectorySample {
        reads.push([agent, time]);
        return {
          position: { x: agent, y: 0, z: time - 2 },
          velocity: { x: 0, y: 0, z: 1 },
        };
      },
    }));

    assert.deepEqual(
      sampleCrowdTrajectories(paths, { start: 2, end: 2.875 }, 0.25, 2),
      [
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
      ],
    );
    assert.deepEqual(reads, [
      [1, 2], [2, 2], [1, 2.5], [2, 2.5], [1, 2.875], [2, 2.875],
    ]);
  });

  it("includes a clamped tail only when its grid index is selected", () => {
    const path: IReader = {
      at: (time: number): IAutoMovieCrowdAgent.ITrajectorySample => ({
        position: { x: 0, y: 0, z: time - 2 },
        velocity: { x: 0, y: 0, z: 1 },
      }),
    };
    const interval = { start: 2, end: 2.625 };
    const dense = sampleCrowdTrajectories([path], interval, 0.25, 1);
    assert.deepEqual(dense[0]!.map(({ time }) => time), [2, 2.25, 2.5, 2.625]);
    const sparse = sampleCrowdTrajectories([path], interval, 0.25, 2);
    assert.deepEqual(sparse, [
      [
        { time: 2, x: 0, y: 0, z: 0 },
        { time: 2.5, x: 0, y: 0, z: 0.5 },
      ],
    ]);
  });
});
