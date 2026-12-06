import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMoviePose,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { compareHumanLimbPair } from "./compareHumanLimbPair";

describe("compareHumanLimbPair", () => {
  const pose = (x: number, joints: IAutoMoviePose["joints"]): IAutoMoviePose => ({
    skeleton: "fixture",
    root: {
      translation: { x, y: 0.9, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    joints,
  });
  const goals = (height: number): Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal> => ({
    left: { point: { x: 0.3, y: height, z: 0.2 }, bend: { x: 0.4, y: 1, z: 0 } },
    right: { point: { x: -0.3, y: 1, z: 0.2 }, bend: { x: -0.4, y: 1, z: 0 } },
  });
  const spine = { bone: "spine", flexion: 5 } as const;
  const chest = { bone: "chest", twist: 3 } as const;

  test("ties a pose listing its joints in another order", () => {
    assert.equal(compareHumanLimbPair(pose(0, [spine, chest]), goals(1), pose(0, [chest, spine]), goals(1)), 0);
  });

  test("orders by the left goal where the poses tie, and reverses when exchanged", () => {
    const a: IAutoMoviePose = pose(0, [spine, chest]);
    assert.deepStrictEqual(
      [compareHumanLimbPair(a, goals(1), a, goals(2)), compareHumanLimbPair(a, goals(2), a, goals(1))],
      [-1, 1],
    );
  });

  test("orders by the right goal where the rest ties", () => {
    const a: IAutoMoviePose = pose(0, [spine]);
    const lower: Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal> = {
      ...goals(1),
      right: { point: { x: -0.3, y: 0.5, z: 0.2 }, bend: { x: -0.4, y: 1, z: 0 } },
    };
    assert.equal(compareHumanLimbPair(a, lower, a, goals(1)), -1);
  });

  test("orders by the root before the goals", () => {
    // The root's x decides although the left goal orders the other way.
    assert.equal(compareHumanLimbPair(pose(1, [spine]), goals(1), pose(0, [spine]), goals(2)), 1);
  });

  test("orders by the joints before the goals", () => {
    assert.equal(
      compareHumanLimbPair(pose(0, [{ bone: "spine", flexion: 4 }]), goals(2), pose(0, [spine]), goals(1)),
      -1,
    );
  });
});
