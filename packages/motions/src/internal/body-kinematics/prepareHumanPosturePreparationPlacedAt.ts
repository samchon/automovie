import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

import type { IHumanPosturePreparationPlaced } from "../jump/IHumanPosturePreparationPlaced";
import type { IHumanPosturePreparationSource } from "./IHumanPosturePreparationSource";
import { humanPostureHeading } from "./humanPostureHeading";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * A posture placed from a source, and its solve: the source's solve with the
 * placed root, or the posture's own fit where the source's cannot be placed.
 */
export function prepareHumanPosturePreparationPlacedAt(
  source: IHumanPosturePreparationSource,
): (posture: IAutoMovieMotionHumanPosture) => IHumanPosturePreparationPlaced {
  const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    source.solved;
  const root: typeof solved.pose.root = solved.pose.root;
  if (!source.placeable || root === null) {
    const resolve = prepareResolveHumanPosture(source.body);
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): IHumanPosturePreparationPlaced => ({
      posture,
      source,
      solved: resolve(posture),
    });
  }
  const free: boolean = Object.keys(source.raw.limbs).length === 0;
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IHumanPosturePreparationPlaced => ({
    posture,
    source,
    solved: {
      ...solved,
      pose: {
        ...solved.pose,
        root: {
          ...root,
          translation: { ...posture.root },
          rotation: free ? humanPostureHeading(posture) : root.rotation,
        },
      },
    },
  });
}
