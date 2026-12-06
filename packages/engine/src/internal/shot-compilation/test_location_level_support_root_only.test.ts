import { AutoMovieEngineViolationCollector } from "@automovie/engine";
import type {
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { plantPerformShotStanceFeet } from "./plantPerformShotStanceFeet";
import { levelSupportFloor } from "../../../../../tooling/test-runner/src/support/engine/levelSupportFloor";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Root-only stage support keeps the sampled path and a held post-clip root.
 *
 * Scenarios:
 * 1. The linear root can cross the off-grid seam and hold on the same floor.
 * 2. A late support switch rejects the first off-footprint root sample.
 * 3. A different support after the clip ends rejects its held terminal root.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the root-only route, the exact floor seam and the terminal support boundary.
 * @evidence contracts/development/testing.md#behavioral-verification Runs the shot's planting stage with an admitted scene and a compiled motion without a gait. Observes optional joint-list reads through the ordinary pose records and checks the located support findings and untouched motion identity.
 * @evidence contracts/development/testing.md#independent-expectations The authored root is x = t through second 1, then holds at x = 1. The 24 Hz grid first clears the path at second 1/3 when support switches at 3/8 rather than the exact seam of 5/16.
 */
export function test_location_level_support_root_only(): void {
  let jointReads: number = 0;
  const stagedRoot = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const motion: IAutoMovieMotion = {
    id: "root-path",
    skeleton: "rig",
    duration: 1,
    loop: "none",
    keyframes: [0, 1].map((time): IAutoMovieKeyframe => ({
      time,
      pose: {
        skeleton: "rig",
        root:
          time === 0
            ? null
            : { ...stagedRoot, translation: { x: time, y: 0, z: 0 } },
        get joints(): IAutoMovieKeyframe["pose"]["joints"] {
          ++jointReads;
          return [
            { bone: "hips", flexion: 5 * time, abduction: null, twist: null },
          ];
        },
      },
      expression: null,
      easing: "linear",
      bezier: null,
    })),
  };
  function check(seam: number, held: string): AutoMovieEngineViolationCollector {
    const motions: Record<string, IAutoMovieMotion> = { knightA: motion };
    const out = new AutoMovieEngineViolationCollector();
    const plants = plantPerformShotStanceFeet(
      {
        staged: {
          success: true,
          scene: {
            id: "hall",
            name: null,
            nodes: [
              {
                id: "knightA",
                model: "knightA",
                motion: null,
                pose: null,
                transform: stagedRoot,
              },
            ],
            cameras: [],
            lights: [],
            space: {
              id: "hall",
              surfaces: [
                levelSupportFloor("path", -1, 5 / 16, 0),
                levelSupportFloor("room", 5 / 16, 1, 0),
                levelSupportFloor("far", 2, 3, 0),
              ],
              walkable: ["path", "room", "far"],
            },
          },
          mounts: [],
          supports: [
            {
              node: "knightA",
              windows: [
                { from: 0, surfaces: ["path"] },
                { from: seam, surfaces: ["room"] },
                { from: 1.25, surfaces: [held] },
              ],
            },
          ],
        },
        motions,
        previous: null,
        skeleton: () => null,
        jointAxes: undefined,
        restFrames: undefined,
      },
      { duration: 1.5, out },
    );
    TestValidator.predicate(
      "root support checks leave the unplanted clip untouched",
      plants.length === 0 && motions.knightA === motion,
    );
    return out;
  }
  TestValidator.equals(
    "the exact seam and held endpoint admit",
    check(5 / 16, "room").items,
    [],
  );
  for (const [seam, held, time, x] of [
    [3 / 8, "room", 1 / 3, 1 / 3],
    [5 / 16, "far", 1.25, 1],
  ] as const) {
    const { items } = check(seam, held);
    const value = items[0]?.value as
      | { time: number; position: IAutoMovieVector3 }
      | undefined;
    TestValidator.predicate(
      `the root misses its assigned floor at ${time}s`,
      items.length === 1 &&
        items[0]?.path === '$compiled["knightA"].support' &&
        value !== undefined &&
        nclose(value.time, time) &&
        vclose(value.position, { x, y: 0, z: 0 }),
    );
  }
  TestValidator.equals(
    "no joint lists are read for root support",
    jointReads,
    0,
  );
}
