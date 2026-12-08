import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Where a tool's grip is presented for a use ahead of the body: ahead of the
 * shoulder by six tenths of the arm and a tenth below it, where a tool is
 * held to be aimed (provisional shares). The grasp chosen for a use is judged
 * with the grip there (`presented`), and a law that presents the tool puts it
 * there (`StrikingRoll.hand`), so the pose a grasp is judged at is the pose a
 * law presents.
 * Parameter bones: The body's bones where it presents the tool.
 * Parameter side: The hand.
 * Parameter yaw: The body's heading, degrees.
 * Returns: The grip socket's place, world metres.
 */
export function placeGraspUse(
  bones: readonly (
    | Pick<IAutoMovieResolvedBone, "worldPosition">
    | undefined
  )[],
  side: AutoMovieHumanSide,
  yaw: number,
): IAutoMovieVector3 {
  function joint(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return (
      bones[AutoMovieEngineBoneIndex[bone]]?.worldPosition ?? {
        x: 0,
        y: 0,
        z: 0,
      }
    );
  }
  const shoulder: IAutoMovieVector3 = joint(`${side}UpperArm`);
  const elbow: IAutoMovieVector3 = joint(`${side}LowerArm`);
  const arm: number =
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(elbow, shoulder),
    ) +
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(joint(`${side}Hand`), elbow),
    );
  const heading: number = (yaw * Math.PI) / 180;
  return {
    x: shoulder.x + 0.6 * arm * Math.sin(heading),
    y: shoulder.y - 0.1 * arm,
    z: shoulder.z + 0.6 * arm * Math.cos(heading),
  };
}
