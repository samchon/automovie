import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { humanFootSockets } from "../../posture/internal/humanFootSockets";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";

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
  const feet: IPin[] = SIDES.map((side: AutoMovieHumanSide): IPin => {
    const socket: IAutoMovieMotionHumanFoot.Socket = humanFootSockets(
      body,
      landing,
      side,
    ).reduce(
      (
        lowest: IAutoMovieMotionHumanFoot.ISocket,
        other: IAutoMovieMotionHumanFoot.ISocket,
      ): IAutoMovieMotionHumanFoot.ISocket =>
        other.point.y < lowest.point.y ? other : lowest,
    ).socket;
    return {
      side,
      socket,
      extension:
        socket === "toe"
          ? (AutoMovieEngineKinematics.getConstraint(
              `${side}Toes`,
              body.bones[AutoMovieEngineBoneIndex[`${side}Toes`]]?.constraint ??
                null,
            )?.flexion?.max ?? 0)
          : 0,
      point: humanFootSockets(body, standing, side).find(
        (s: IAutoMovieMotionHumanFoot.ISocket): boolean => s.socket === socket,
      )!.point,
    };
  });
  return (
    posture: IAutoMovieMotionHumanPosture,
    bones: Bones,
  ): IAutoMovieMotionHumanPosture => {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    for (const { side, socket, point, extension } of feet) {
      const ankle: IAutoMovieResolvedBone =
        bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
      const knee: IAutoMovieResolvedBone =
        bones[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!;
      if (socket === "toe") {
        // The front of the forefoot stays level on its entry point while
        // the heel rises, up to the toe hinge's admitted extension. The
        // ankle retains its actual world rotation about the material toe.
        const toes: number = Math.min(
          extension,
          Math.max(0, -humanFootPitch(ankle.worldRotation)),
        );
        const local: IAutoMovieVector3 = humanFootOffset(
          body,
          side,
          socket,
          toes,
        );
        joints[`${side}Toes`] = [toes, 0, 0];
        limbs[`${side}Leg`] = {
          point: AutoMovieEngineVector3.subtract(
            point,
            AutoMovieEngineQuaternion.rotateVector(ankle.worldRotation, local),
          ),
          rotation: ankle.worldRotation,
          bend: AutoMovieEngineVector3.add(knee.worldPosition, posture.root),
          planted: true,
        };
        continue;
      }
      const placed: IAutoMovieVector3 = humanFootSockets(
        body,
        bones,
        side,
      ).find(
        (s: IAutoMovieMotionHumanFoot.ISocket): boolean => s.socket === socket,
      )!.point;
      limbs[`${side}Leg`] = {
        point: AutoMovieEngineVector3.add(
          point,
          AutoMovieEngineVector3.subtract(ankle.worldPosition, placed),
        ),
        rotation: ankle.worldRotation,
        bend: AutoMovieEngineVector3.add(knee.worldPosition, posture.root),
        planted: true,
      };
    }
    return { ...posture, joints, limbs };
  };
}

/*
 * Posed bones of the ankles, knees and actual sole sockets.
 */
type Bones = IAutoMovieResolvedBones;

/*
 * One retained point of a sole, selected by the posture it bears on.
 */
interface IPin {
  /*
   * The leg keeping this plant.
   */
  side: AutoMovieHumanSide;

  /*
   * The point of the sole about which the foot rolls.
   */
  socket: IAutoMovieMotionHumanFoot.Socket;

  /*
   * The foot's point of contact at the standing key, world metres.
   */
  point: IAutoMovieVector3;

  /*
   * The toe hinge's available extension, degrees, when its skin bears.
   */
  extension: number;
}

/*
 * Place the actual landed root and its two foot goals.
 */
type Write = (
  posture: IAutoMovieMotionHumanPosture,
  bones: Bones,
) => IAutoMovieMotionHumanPosture;

/*
 * Fixed order for the feet of a standing posture.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
