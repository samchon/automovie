import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IWalkPoleFramePole } from "./IWalkPoleFramePole";
import type { IWalkPoleFrameGoal } from "./IWalkPoleFrameGoal";
import type { IWalkPoleFrameHand } from "./IWalkPoleFrameHand";
import { walkPoleFrameArm as arm } from "./walkPoleFrameArm";

/*
 * Each holding hand's goal for the prop placed by its line.
 * Parameter pole: The prop and its hands.
 * Returns: One goal per holding hand, the carrying one first, read at the
 * carrying hand's grip, world metres, the unit way from that grip to the end,
 * world, and each holding arm's shoulder joint, world metres.
 */
export function preparePlaceWalkPoleFrame(
  pole: IWalkPoleFramePole,
): (
  grip: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  shoulder: (side: AutoMovieHumanSide) => IAutoMovieVector3,
) => IWalkPoleFrameGoal[] {
  const shortest: (to: IAutoMovieVector3) => IAutoMovieQuaternion =
    AutoMovieEngineMath.prepareRotationBetween(pole.axis);
  const carrying: IAutoMovieVector3 = pole.hands[0]!.grip;
  const hands: readonly IHolding[] = pole.hands.map(
    ({ side, held, proximal, grip, socket }: IWalkPoleFrameHand): IHolding => {
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        held.rotation,
      );
      return {
        side,
        inverse,
        forearm: AutoMovieEngineQuaternion.rotateVector(inverse, proximal),
        arm: AutoMovieEngineVector3.subtract(grip, carrying),
        grip,
        socket,
      };
    },
  );
  return (
    grip: IAutoMovieVector3,
    axis: IAutoMovieVector3,
    shoulder: (side: AutoMovieHumanSide) => IAutoMovieVector3,
  ): IWalkPoleFrameGoal[] => {
    const turn: IAutoMovieQuaternion = shortest(axis);
    // The roll about the line that best turns each forearm toward its
    // shoulder.
    let a: number = 0;
    let b: number = 0;
    for (const { side, forearm, arm } of hands) {
      const v: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        turn,
        forearm,
      );
      const held: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        grip,
        AutoMovieEngineQuaternion.rotateVector(turn, arm),
      );
      const way: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(shoulder(side), held),
      );
      a +=
        AutoMovieEngineVector3.dot(v, way) -
        AutoMovieEngineVector3.dot(axis, v) *
          AutoMovieEngineVector3.dot(axis, way);
      b += AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.cross(axis, v),
        way,
      );
    }
    const frame: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
          (Math.atan2(b, a) * 180) / Math.PI,
        ),
        turn,
      ),
    );
    const origin: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      grip,
      AutoMovieEngineQuaternion.rotateVector(frame, carrying),
    );
    return hands.map(
      ({ side, inverse, grip, socket }: IHolding): IWalkPoleFrameGoal => {
        const rotation: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(frame, inverse),
          );
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          origin,
          AutoMovieEngineQuaternion.rotateVector(frame, grip),
        );
        return {
          side,
          wrist: AutoMovieEngineVector3.subtract(
            point,
            AutoMovieEngineQuaternion.rotateVector(rotation, socket),
          ),
          rotation,
          grip: point,
        };
      },
    );
  };
}

/*
 * A holding hand as the prop's line places it.
 */
interface IHolding extends Pick<
  IWalkPoleFrameHand,
  "side" | "grip" | "socket"
> {
  /*
   * The hand's rotation in the prop's frame.
   */
  inverse: IAutoMovieQuaternion;

  /*
   * The unit way from the wrist toward the elbow, in the prop's frame.
   */
  forearm: IAutoMovieVector3;

  /*
   * Its grip from the carrying hand's, in the prop's frame.
   */
  arm: IAutoMovieVector3;
}
