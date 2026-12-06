import type { IAutoMovieCrowdAgent, IAutoMovieSteerCrowd } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { crowdSteer } from "./crowdSteer";

function agent(
  x: number,
  z: number,
  goalX: number,
  goalZ: number,
): IAutoMovieCrowdAgent {
  return {
    at: { x, y: 0, z },
    goal: { x: goalX, y: 0, z: goalZ },
    radius: 0.25,
    speed: 1.3,
    start: 0,
  };
}

function poses(
  result: IAutoMovieSteerCrowd.IResult,
  times: readonly number[],
): number[] {
  const values: number[] = [];
  for (const t of times)
    for (const trajectory of result.trajectories) {
      const { position, velocity } = trajectory.at(t);
      values.push(position.x, position.z, velocity.x, velocity.z);
    }
  return values;
}

const TIMES: readonly number[] = Array.from(
  { length: 97 },
  (_: unknown, i: number): number => i / 12,
);

describe("crowdSteer", () => {
  test("keeps two head-on agents at least their summed radii apart", () => {
    const result = crowdSteer({
      agents: [agent(0, 0, 0.01, 10), agent(0.01, 10, 0, 0)],
      start: 0,
      end: 14,
    });
    for (let t: number = 0; t <= 14; t += 1 / 24) {
      const a = result.trajectories[0]!.at(t).position;
      const b = result.trajectories[1]!.at(t).position;
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 0.5 - 1e-9);
    }
  });

  test("gives each agent the same trajectory in any input order", () => {
    const agents: IAutoMovieCrowdAgent[] = [
      agent(-3, 0, 3, 0.2),
      agent(3, 0.1, -3, 0),
      agent(0, -3, 0.1, 3),
    ];
    const forward = crowdSteer({ agents, start: 0, end: 8 });
    const reversed = crowdSteer({
      agents: [...agents].reverse(),
      start: 0,
      end: 8,
    });
    for (const [i, trajectory] of forward.trajectories.entries())
      for (const t of TIMES)
        assert.deepEqual(trajectory.at(t), reversed.trajectories[2 - i]!.at(t));
  });

  test("reads each agent independently of the order of reads", () => {
    const agents: IAutoMovieCrowdAgent[] = [
      agent(-3, 0, 3, 0.2),
      agent(3, 0.1, -3, 0),
      agent(0, -3, 0.1, 3),
    ];
    const props: IAutoMovieSteerCrowd.IProps = {
      agents,
      start: 0,
      end: 8,
      panic: { start: 2, body: 1500, friction: 3000, speed: 2 },
    };
    const expected: number[] = poses(crowdSteer(props), TIMES);
    const result = crowdSteer(props);
    // Interleave two clocks, then read backwards, before the ordered read.
    for (const t of TIMES)
      for (const trajectory of result.trajectories) {
        trajectory.at(t);
        trajectory.at(8 - t);
      }
    poses(result, [...TIMES].reverse());
    assert.deepEqual(poses(result, TIMES), expected);
  });

  test("refuses a non-positive radius or speed by agent", () => {
    assert.throws(
      () => crowdSteer({ agents: [{ ...agent(0, 0, 1, 0), radius: 0 }], start: 0, end: 1 }),
      /agent 0's radius 0 is not positive/,
    );
    assert.throws(
      () =>
        crowdSteer({
          agents: [agent(0, 0, 1, 0), { ...agent(2, 0, 1, 0), speed: -1 }],
          start: 0,
          end: 1,
        }),
      /agent 1's speed -1 is not positive/,
    );
  });

  test("refuses an interval that does not run forward", () => {
    assert.throws(
      () => crowdSteer({ agents: [agent(0, 0, 1, 0)], start: 2, end: 2 }),
      /the interval 2 to 2 is not forward/,
    );
    assert.deepEqual(crowdSteer({ agents: [], start: 2, end: 1 }), {
      trajectories: [],
      contacts: [],
    });
  });
});
