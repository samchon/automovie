import type {
  IAutoMovieHumanPostureRotation,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTurnHumanPosture,
} from "@automovie/interface";

import type { IHumanPosturePreparationPlaced } from "../jump/IHumanPosturePreparationPlaced";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { turnHumanPosture } from "./turnHumanPosture";

/*
 * Carry a placed solve through a numeric rigid turn: the posture takes the
 * rotation, and its solve the turned root.
 * Parameter body: The body the placed solves were solved on.
 * Returns: The stage of a placed solve, which gives the reader of the turned
 * solve at a rotation.
 */
export function prepareHumanPosturePreparationTurned(
  body: IAutoMovieMotionHumanBody,
): (
  placed: IHumanPosturePreparationPlaced,
) => (rotation: IAutoMovieHumanPostureRotation) => IHumanPosturePreparationPlaced {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (
    placed: IHumanPosturePreparationPlaced,
  ): ((
    rotation: IAutoMovieHumanPostureRotation,
  ) => IHumanPosturePreparationPlaced) => {
    const { source, solved }: IHumanPosturePreparationPlaced = placed;
    const root: typeof solved.pose.root = solved.pose.root;
    if (!source.placeable || root === null)
      return (
        rotation: IAutoMovieHumanPostureRotation,
      ): IHumanPosturePreparationPlaced => {
      const posture: IAutoMovieMotionHumanPosture = {
        ...placed.posture,
        rotation,
      };
      return { posture, source, solved: resolve(posture) };
    };
    return (
      rotation: IAutoMovieHumanPostureRotation,
    ): IHumanPosturePreparationPlaced => {
      const posture: IAutoMovieMotionHumanPosture = {
        ...placed.posture,
        rotation,
      };
      const turn: IAutoMovieMotionHumanTurnHumanPosture.ITurned =
        turnHumanPosture(posture);
      return {
        posture,
        source,
        solved: {
          ...solved,
          pose: {
            ...solved.pose,
            root: {
              ...root,
              translation: turn.position,
              rotation: turn.rotation,
            },
          },
        },
      };
    };
  };
}
