import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanWorkout,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { workoutTemplatePlanFixtures } from "../../../../tooling/test-runner/src/support/motions/exercise/workoutTemplatePlanFixtures";

const { IDENTITY, time } = workoutTemplatePlanFixtures;

/**
 * Pin the four support stations of each staged floor hold.
 *
 * Scenarios:
 *
 * 1. Plank bears on toe tips. Downward dog bears on whole soles.
 * 2. The four windows remain open from entry through the fixed hold.
 * 3. The terminal pose declares a leaning base and admits no cut.
 *
 */
export async function test_motions_exercise_workout_template_plan_floor(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const rest: ReturnType<typeof AutoMovieMotionHumanPose.prepareRest> =
    AutoMovieMotionHumanPose.prepareRest(context, {
      support: {
        type: "world",
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      },
    });
  for (const kind of ["plank", "downwardDog"] as const) {
    const plank: boolean = kind === "plank";
    const posture: IAutoMovieMotionHumanPosture = {
      ...entry,
      pitch: plank ? 68 : 140,
      limbs: {},
      joints: {
        leftUpperArm: plank ? [68, 5, 0] : [175, 5, 0],
        rightUpperArm: plank ? [68, 5, 0] : [175, 5, 0],
        leftLowerArm: [5, 0, 0],
        rightLowerArm: [5, 0, 0],
        leftHand: plank ? [-90, 0, 0] : [-50, 0, 0],
        rightHand: plank ? [-90, 0, 0] : [-50, 0, 0],
        leftToes: plank ? [70, 0, 0] : [0, 0, 0],
        rightToes: plank ? [70, 0, 0] : [0, 0, 0],
        leftUpperLeg: plank ? [0, 0, 0] : [105, 0, 0],
        rightUpperLeg: plank ? [0, 0, 0] : [105, 0, 0],
        leftFoot: plank ? [0, 0, 0] : [35, 0, 0],
        rightFoot: plank ? [0, 0, 0] : [35, 0, 0],
      },
    };
    const staged: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        supports: [],
        posture: { ...posture, root: { ...posture.root, y: rest(posture) } },
      },
    );
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      staged.entry.pose,
    );
    const { regions, sockets }: IAutoMovieHumanoidSurfaces.ISurfaces = body.surfaces;
    const params: AutoMovieMotionHumanWorkout.IFloorHold = {
      kind,
      approach: 0.25,
      hold: 2,
      palms: {
        left: station(bones, regions.palmLeft),
        right: station(bones, regions.palmRight),
      },
      feet: {
        left: station(bones, plank ? sockets.toeLeft : sockets.soleLeft),
        right: station(bones, plank ? sockets.toeRight : sockets.soleRight),
      },
    };
    const plan: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanWorkout.floorHold({ ...staged, params });
    TestValidator.predicate(
      `${kind} fixed floor hold cue`,
      nclose(time(plan, "supported"), 0.25) &&
        nclose(time(plan, "held"), 2.25) &&
        nclose(plan.end, 2.25),
    );
    TestValidator.equals(
      `${kind} palm and foot modes`,
      plan.contacts.map(({ part, kind, socket }) => [
        part,
        kind,
        typeof socket === "object" ? socket.type : socket,
      ]),
      [
        ["leftHand", "bear", undefined],
        ["rightHand", "bear", undefined],
        ["leftFoot", "plant", plank ? "toe" : "point"],
        ["rightFoot", "plant", plank ? "toe" : "point"],
      ],
    );
    TestValidator.predicate(
      `${kind} supports bear throughout`,
      plan.contacts.every(
        ({ start, end }) => nclose(start, 0) && nclose(end, 1),
      ),
    );
    TestValidator.equals(
      `${kind} terminal supported pose`,
      [plan.ends?.kind, plan.interrupts],
      ["leaning", {}],
    );
  }
}

/** Fit the plan at fixed stations taken from the fixture's staged pose. */
function station(
  bones: IAutoMovieResolvedBones,
  frame: IAutoMovieHumanoidSurfaces.IFrame,
): IAutoMovieMotionFrameTargetWorld {
  const placed: IAutoMovieHumanoidSurfaces.IPlaceResult =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(frame)(
      bones[AutoMovieEngineBoneIndex[frame.bone]]!,
    );
  return {
    type: "world",
    transform: {
      position: placed.point,
      rotation: AutoMovieEngineMath.rotationBetween(
        { x: 0, y: 1, z: 0 },
        AutoMovieEngineVector3.scale(placed.normal, -1),
      ),
    },
  };
}
