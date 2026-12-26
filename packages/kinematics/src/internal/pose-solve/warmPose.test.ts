import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieRig,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { frameOfLink } from "../frame-moving/frameOfLink";
import { sweepScene } from "../statement-measuring/sweepScene";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { wishFrame } from "../test/wishFrame";
import type { IPoseProblem } from "./IPoseProblem";
import { beginPose } from "./beginPose";
import { solvePose } from "./solvePose";
import { stateProblem } from "./stateProblem";
import { warmPose } from "./warmPose";

const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;
const HALF_Z = { x: 0, y: 0, z: 1, w: 0 } as const;
const TILTED = { type: "bounded", least: -30, most: 30 } as const;

/**
 * Build a generic 5-link rig with trunk/girdle ancestors, a spherical ball-joint
 * upper limb, a straight hinge mid-joint (starting at 0 deg), and a movable distal
 * end-effector reaching a stationary target site on the opposite side of its root.
 */
function buildFiveLinkBallArmRig(): IAutoMovieRig {
  const freedom = (least: number, most: number) => ({
    range: { least, most },
    rest: 0,
  });
  return {
    type: "rig",
    id: "ball-arm",
    links: [
      { id: "trunk", mass: null, solids: [] },
      { id: "upperTrunk", mass: null, solids: [] },
      { id: "girdle", mass: null, solids: [] },
      { id: "upperLimb", mass: null, solids: [] },
      { id: "lowerLimb", mass: null, solids: [] },
      { id: "effector", mass: null, solids: [] },
    ],
    joints: [
      {
        id: "upperTrunk",
        parent: "trunk",
        child: "upperTrunk",
        frame: { position: { x: 0, y: 0.12, z: 0 }, rotation: STILL },
        motion: {
          type: "axes",
          axes: [
            { id: "pitch", motion: "turn", direction: { x: 1, y: 0, z: 0 }, ...freedom(-15, 30) },
            { id: "yaw", motion: "turn", direction: { x: 0, y: 1, z: 0 }, ...freedom(-10, 10) },
          ],
        },
      },
      {
        id: "girdle",
        parent: "upperTrunk",
        child: "girdle",
        frame: { position: { x: -0.04, y: 0.08, z: 0 }, rotation: STILL },
        motion: {
          type: "axes",
          axes: [
            { id: "protract", motion: "turn", direction: { x: 0, y: 1, z: 0 }, ...freedom(-15, 15) },
            { id: "elevate", motion: "turn", direction: { x: 0, y: 0, z: 1 }, ...freedom(-10, 45) },
          ],
        },
      },
      {
        id: "upperLimb",
        parent: "girdle",
        child: "upperLimb",
        frame: { position: { x: -0.16, y: 0, z: 0 }, rotation: STILL },
        motion: {
          type: "ball",
          axis: { x: -1, y: 0, z: 0 },
          side: { x: 0, y: 0, z: 1 },
          x: freedom(-170, 170),
          y: freedom(-170, 170),
          twist: freedom(-110, 135),
        },
      },
      {
        id: "lowerLimb",
        parent: "upperLimb",
        child: "lowerLimb",
        frame: { position: { x: -0.3, y: 0, z: 0 }, rotation: STILL },
        motion: {
          type: "axes",
          axes: [
            { id: "bend", motion: "turn", direction: { x: 0, y: 1, z: 0 }, ...freedom(0, 145) },
            { id: "roll", motion: "turn", direction: { x: -1, y: 0, z: 0 }, ...freedom(-80, 80) },
          ],
        },
      },
      {
        id: "effector",
        parent: "lowerLimb",
        child: "effector",
        frame: { position: { x: -0.26, y: 0, z: 0 }, rotation: STILL },
        motion: {
          type: "axes",
          axes: [
            { id: "flex", motion: "turn", direction: { x: 0, y: 1, z: 0 }, ...freedom(-70, 70) },
            { id: "deviate", motion: "turn", direction: { x: 0, y: 0, z: 1 }, ...freedom(-30, 40) },
          ],
        },
      },
    ],
    sites: [
      {
        id: "oppositeTrunk",
        surface: { type: "point" },
        on: {
          type: "link",
          id: "trunk",
          frame: {
            position: { x: 0.08, y: 0.1, z: 0.14 },
            rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
          },
        },
      },
      {
        id: "palm",
        surface: { type: "point" },
        on: {
          type: "link",
          id: "effector",
          frame: {
            position: { x: -0.08, y: -0.015, z: 0 },
            rotation: { x: 0, y: 0, z: 1, w: 0 },
          },
        },
      },
    ],
    ends: [
      {
        id: "arm",
        from: "trunk",
        site: "palm",
        rest: { position: { x: -0.84, y: 0.185, z: 0 }, rotation: STILL },
        bend: {
          type: "toward",
          joint: "lowerLimb",
          direction: { x: 0, y: 0, z: -1 },
        },
      },
    ],
  };
}

describe("warmPose", (): void => {
  test("warm-starts a 5-link spherical-shoulder + straight-elbow + movable-wrist arm across its own trunk", (): void => {
    const rig: IAutoMovieRig = buildFiveLinkBallArmRig();
    const across: IAutoMovieStagingStatement = {
      type: "relation",
      id: "across",
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      meet: "frames",
      a: { type: "body", body: "ball-arm", frame: "oppositeTrunk" },
      b: {
        type: "offset",
        from: { type: "body", body: "ball-arm", frame: "palm" },
        by: { position: { x: 0, y: 0, z: 0 }, rotation: HALF_Z },
      },
      hold: { turnX: TILTED, turnY: { type: "open" }, turnZ: TILTED },
    };
    const stated: stateBodies.IStated = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [across],
    });
    const poseProps = askPose(stated);
    const problem: IPoseProblem = stateProblem({
      ...poseProps,
      habits: Int32Array.from(poseProps.costs.keys()),
    });
    const begun: IAutoMovieResolvedPose = beginPose(problem);
    const warmed: IAutoMovieResolvedPose | null = warmPose(problem, begun);
    assert.ok(warmed !== null, "expected spherical 5-link chain with explicit bend hinge to warm-start");

    const own = problem.bodies[0]!;
    const hingeLink: number = own.rig.links.findIndex(({ id }) => id === "lowerLimb");
    const effectorLink: number = own.rig.links.findIndex(({ id }) => id === "effector");
    const trunkSite = rig.sites!.find(({ id }) => id === "oppositeTrunk")!;
    assert.ok(trunkSite.on.type === "link");
    const hingeStart: number = own.rig.links[hingeLink]!.first;
    const effectorStart: number = own.rig.links[effectorLink]!.first;
    const warmedValues: Float64Array = warmed.bodies[0]!.values;
    assert.ok(
      Math.abs(warmedValues[hingeStart]!) > 10,
      `expected elbow hinge to bend out of straight singularity, got ${warmedValues[hingeStart]}`,
    );
    assert.equal(warmedValues[effectorStart], begun.bodies[0]!.values[effectorStart]);
    assert.equal(warmedValues[effectorStart + 1], begun.bodies[0]!.values[effectorStart + 1]);

    const distOf = (pose: IAutoMovieResolvedPose): number => {
      const swept = sweepScene(problem.ground, pose, []).placing.links[0]!.frames;
      const effectorWorld = frameOfLink(swept, effectorLink);
      const targetWorld = trunkSite.on.type === "link" ? trunkSite.on.frame.position : { x: 0, y: 0, z: 0 };
      return V.distance(effectorWorld.position, targetWorld);
    };
    assert.ok(
      distOf(warmed) < distOf(begun) - 0.3,
      `expected warmPose to substantially close gap (${distOf(begun).toFixed(3)} -> ${distOf(warmed).toFixed(3)})`,
    );

    const solved = acceptStaged(
      solvePose({ ...poseProps, habits: Int32Array.from(poseProps.costs.keys()), rounds: 200 }),
    );
    assert.ok(
      solved.answers.every(({ outcome }) => outcome.type === "met"),
      `expected full solvePose to meet across-trunk touch: ${JSON.stringify(solved.answers)}`,
    );
  });

  test("keeps rejecting planar non-ball chains with a movable distal hinge", (): void => {
    const planar: IAutoMovieRig = drawChain(
      "planar-three",
      [{ length: 0.5 }, { length: 0.5 }, { length: 0.25 }],
      {
        ends: [
          {
            id: "reach",
            from: "base",
            site: "tip",
            rest: { position: { x: 0, y: 1.25, z: 0 }, rotation: STILL },
            bend: { type: "toward", joint: "joint-2", direction: { x: 0, y: 0, z: 1 } },
          },
        ],
      },
    );
    const stated: stateBodies.IStated = stateBodies({
      bodies: [{ rig: planar, fixed: true }],
      statements: [
        wishFrame({
          id: "reach-target",
          of: { type: "body", body: "planar-three", frame: "tip" },
          hold: { x: 0.4, y: 0.6, z: 0 },
        }),
      ],
    });
    const poseProps = askPose(stated);
    const problem: IPoseProblem = stateProblem({
      ...poseProps,
      habits: Int32Array.from(poseProps.costs.keys()),
    });
    const begun: IAutoMovieResolvedPose = beginPose(problem);
    assert.equal(warmPose(problem, begun), null);
  });
});
