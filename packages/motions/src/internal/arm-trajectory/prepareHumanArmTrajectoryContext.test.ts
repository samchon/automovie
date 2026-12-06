import { AutoMovieEngineRigidTransform, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareDecodeHumanArm } from "../arm-placement/prepareDecodeHumanArm";
import { preparePlaceHumanArm } from "../arm-placement/preparePlaceHumanArm";
import type { IContext } from "./human-arm-trajectory-model/IContext";
import { prepareDeepest } from "./human-arm-trajectory-pairs/prepareDeepest";
import { HUMAN_ARM_DIMENSIONS } from "./kinematics/HUMAN_ARM_DIMENSIONS";
import { prepareHumanArmSetup } from "./kinematics/prepareHumanArmSetup";
import { prepareHumanArmTrajectoryContext } from "./prepareHumanArmTrajectoryContext";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function box(id: string, half: number): IAutoMoviePhysicalShapeBox {
  return {
    kind: "box",
    id,
    material: "leather",
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    halfExtents: { x: half, y: half, z: half },
  };
}

describe("prepareHumanArmTrajectoryContext", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = prepareHumanArmSetup(body, "right");
  const pose: IAutoMoviePose = { skeleton: body.skeleton.id, root: null, joints: [] };
  const coordinates: number[] = new Array<number>(HUMAN_ARM_DIMENSIONS).fill(0);
  coordinates[3] = 60;
  const rest: IAutoMovieMotionHumanArmClearance.IArm = prepareDecodeHumanArm(setup)(coordinates);
  const of = prepareHumanArmTrajectoryContext(body, ["right"]);
  function still(
    others: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    carried?: IAutoMovieMotionHumanColliders.IFramed,
  ): IContext {
    return of({
      body,
      times: [0],
      bases: [{ pose, others }],
      arms: [{ side: "right", rest, sites: [undefined], ...(carried === undefined ? {} : { held: carried }) }],
      still: true,
    });
  }
  // A box held 0.3 m from the wrist across the hand's length (the wrist to
  // the fingertip, `IFrame.tip`), so no probe of the arm comes near it.
  const tip: IAutoMovieVector3 = still([]).frames[0]![0]!.tip;
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(tip, { x: 0, y: 0, z: 1 }),
  );
  const held: IAutoMovieMotionHumanColliders.IFramed = {
    pose: { position: AutoMovieEngineVector3.scale(across, 0.3), rotation: IDENTITY },
    shapes: [box("shoe", 0.04)],
  };
  // Where the hand carries the box's centre at these coordinates.
  const bare: IContext = still([], held);
  const placed: IAutoMovieMotionHumanArmGeometry.IPlaced =
    preparePlaceHumanArm(setup)(bare.frames[0]![0]!)(coordinates);
  const centre: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint({
    position: placed.wrist,
    rotation: placed.hand,
  })(held.pose.position);
  // Another body's sphere about the box, 0.08 m round, past the box's half
  // diagonal (0.04 √3 m) however the hand turns it.
  const obstacle: IAutoMovieMotionHumanColliders.IPlaced = {
    bone: "hips",
    pose: { position: centre, rotation: IDENTITY },
    shapes: [
      {
        kind: "sphere",
        id: "partner",
        material: "skin",
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
        radius: 0.08,
      },
    ],
  };

  function obstructed(context: IContext): boolean {
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = context.frames[0]![0]!;
    const index: number = frame.shapes.findIndex((shape) => shape.shape === obstacle.shapes[0]);
    const arm = preparePlaceHumanArm(setup)(frame)(coordinates);
    return Array.from(prepareDeepest(context, 0)(0)(arm)).some(
      (pair) => pair.shape === index && pair.short > 0 && !pair.rested,
    );
  }

  test("an obstacle only the held object reaches is no obstruction of the bare arm", () => {
    assert.equal(obstructed(still([obstacle])), false);
  });

  test("the held object riding the hand is obstructed by it", () => {
    assert.equal(obstructed(still([obstacle], held)), true);
  });

  test("each arm's held object rides every frame of the problem", () => {
    const context: IContext = of({
      body,
      times: [0, 1, 2],
      bases: [0, 1, 2].map(() => ({ pose, others: [] })),
      arms: [{ side: "right", rest, sites: [undefined, undefined, undefined], held }],
    });
    for (const frame of context.frames[0]!)
      assert.deepStrictEqual(frame.colliders.at(-1)!.pose, held.pose);
  });
});
