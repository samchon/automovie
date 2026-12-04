import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootPitch } from "../../../posture/internal/humanFootPitch";
import { prepareHumanFootOffset } from "../../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFootSockets } from "../../../posture/internal/prepareHumanFootSockets";
import { lieDownBearingLowest } from "./lieDownBearingLowest";

/*
 * Keep both soles fixed while a standing body lowers before it lies down. Each
 * foot pivots on its own bearing socket from the route's first key. The root's
 * existing averaged trajectory and the displayed foot orientations supply the knee
 * poles and foot rotations for the two-bone solver.
 * Parameter body: The body's sole sockets.
 * Parameter standing: The posed standing feet, in world metres.
 * Parameter landing: The relative bones of the first lowered posture.
 * Returns: The writer for the initial descent.
 */
export function prepareLieDownFootPins(
  body: IAutoMovieMotionHumanBody,
  standing: Bones,
  landing: Bones,
): Write {
  const leftSockets: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, "left");
  const rightSockets: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, "right");
  const left: Pin = preparePin(
    body,
    "left",
    body.bones[AutoMovieEngineBoneIndex.leftToes]?.constraint ?? null,
    leftSockets,
    leftSockets(standing),
    leftSockets(landing),
  );
  const right: Pin = preparePin(
    body,
    "right",
    body.bones[AutoMovieEngineBoneIndex.rightToes]?.constraint ?? null,
    rightSockets,
    rightSockets(standing),
    rightSockets(landing),
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    bones: Bones,
  ): IAutoMovieMotionHumanPosture => {
    const leftFoot: IPinned = left(
      posture.root,
      bones,
      bones[AutoMovieEngineBoneIndex.leftFoot]!,
      bones[AutoMovieEngineBoneIndex.leftLowerLeg]!,
    );
    const rightFoot: IPinned = right(
      posture.root,
      bones,
      bones[AutoMovieEngineBoneIndex.rightFoot]!,
      bones[AutoMovieEngineBoneIndex.rightLowerLeg]!,
    );
    return {
      ...posture,
      joints: {
        ...posture.joints,
        ...(leftFoot.toes === undefined ? {} : { leftToes: leftFoot.toes }),
        ...(rightFoot.toes === undefined ? {} : { rightToes: rightFoot.toes }),
      },
      limbs: {
        ...posture.limbs,
        leftLeg: leftFoot.goal,
        rightLeg: rightFoot.goal,
      },
    };
  };
}

/*
 * One foot's pin about the retained point of its sole, selected by the sole it
 * lands on.
 */
function preparePin(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  constraint: Parameters<typeof AutoMovieEngineKinematics.getConstraint>[1],
  sockets: ReturnType<typeof prepareHumanFootSockets>,
  standing: readonly IAutoMovieMotionHumanFoot.ISocket[],
  landing: readonly IAutoMovieMotionHumanFoot.ISocket[],
): Pin {
  const k: number = lieDownBearingLowest(landing);
  // The foot's point of contact at the standing key, world metres.
  const point: IAutoMovieVector3 = standing[k]!.point;
  if (landing[k]!.socket !== "toe")
    return (
      root: IAutoMovieVector3,
      bones: Bones,
      ankle: IAutoMovieResolvedBone,
      knee: IAutoMovieResolvedBone,
    ): IPinned => ({
      toes: undefined,
      goal: {
        point: AutoMovieEngineVector3.add(
          point,
          AutoMovieEngineVector3.subtract(
            ankle.worldPosition,
            sockets(bones)[k]!.point,
          ),
        ),
        rotation: ankle.worldRotation,
        bend: AutoMovieEngineVector3.add(knee.worldPosition, root),
        planted: true,
      },
    });
  // The toe hinge's available extension, degrees, when its skin bears.
  const extension: number =
    AutoMovieEngineKinematics.getConstraint(`${side}Toes`, constraint)?.flexion
      ?.max ?? 0;
  const offset: (toes: number) => IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    "toe",
  );
  return (
    root: IAutoMovieVector3,
    _bones: Bones,
    ankle: IAutoMovieResolvedBone,
    knee: IAutoMovieResolvedBone,
  ): IPinned => {
    // The front of the forefoot stays level on its entry point while
    // the heel rises, up to the toe hinge's admitted extension. The
    // ankle retains its actual world rotation about the material toe.
    const toes: number = Math.min(
      extension,
      Math.max(0, -humanFootPitch(ankle.worldRotation)),
    );
    return {
      toes: [toes, 0, 0],
      goal: {
        point: AutoMovieEngineVector3.subtract(
          point,
          AutoMovieEngineQuaternion.rotateVector(
            ankle.worldRotation,
            offset(toes),
          ),
        ),
        rotation: ankle.worldRotation,
        bend: AutoMovieEngineVector3.add(knee.worldPosition, root),
        planted: true,
      },
    };
  };
}

/*
 * Posed bones of the ankles, knees and actual sole sockets.
 */
type Bones = IAutoMovieResolvedBones;

/*
 * A foot's pin, at the posture's root, its bones, the foot and the lower leg.
 */
type Pin = (
  root: IAutoMovieVector3,
  bones: Bones,
  ankle: IAutoMovieResolvedBone,
  knee: IAutoMovieResolvedBone,
) => IPinned;

/*
 * A pinned foot's goal, and its toes when they bear.
 */
interface IPinned {
  toes: readonly [number, number, number] | undefined;
  goal: IAutoMovieHumanLimbGoal;
}

/*
 * Place the actual landed root and its two foot goals.
 */
type Write = (
  posture: IAutoMovieMotionHumanPosture,
  bones: Bones,
) => IAutoMovieMotionHumanPosture;
