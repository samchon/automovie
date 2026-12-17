import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { IAutoMovieCoreMotionChainAlong } from "../../motion/evaluation/IAutoMovieCoreMotionChainAlong";
import type { AutoMovieCoreMotionPath } from "../../motion/trajectory/AutoMovieCoreMotionPath";
import { carry as bakeMotionPathCarry } from "../motion-path/bake-motion-path/carry";
import type { IChainLinkOffsets as IPrepareChainAlongChainLinkOffsets } from "./prepare-chain-along/IChainLinkOffsets";
import { prepareChainRoll } from "./prepareChainRoll";

/**
 * Read the endpoint samples and carry the leading frame onto each chord.
 *
 * Adapted from Godot 7c97c29 (MIT), scene/3d/spline_ik_3d.cpp and
 * scene/3d/path_3d.cpp. Use the prepared path's baked station, frame and tilt
 * conventions. The authored arc offsets prescribe both endpoints directly.
 */
export function prepareChainAlong(
  path: AutoMovieCoreMotionPath.IPrepared,
  head: IAutoMovieCoreMotionChainAlong.IProps["head"],
  twist: IAutoMovieCoreMotionChainAlong.IProps["twist"],
  offsets: readonly IPrepareChainAlongChainLinkOffsets[],
  length: number,
): IAutoMovieCoreMotionChainAlong.ILaid["at"] {
  const { length: pathLength, closed, at } = path;
  const roll: ((distance: number) => IAutoMovieQuaternion) | undefined =
    twist === undefined ? undefined : prepareChainRoll(twist);
  return (t: number): IAutoMovieRigidTransform[] => {
    const distance: number = head(t);
    if (!closed && (distance < length || distance > pathLength))
      throw new RangeError(
        `The head distance must be in [${length}, ${pathLength}] metres.`,
      );
    // Reduce the head first so a large lap count cannot swallow link offsets.
    const leading: number = closed
      ? AutoMovieCoreMath.positiveModulo(distance, pathLength)
      : distance;
    let trailing: AutoMovieCoreMotionPath.ISample | undefined;
    return offsets.map(
      ({ from, to, sharesPrevious }, index): IAutoMovieRigidTransform => {
        const front: AutoMovieCoreMotionPath.ISample = sharesPrevious
          ? trailing!
          : at(leading - from);
        trailing = at(leading - to);
        const chord: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
          front.point,
          trailing.point,
        );
        if (chord.x === 0 && chord.y === 0 && chord.z === 0)
          throw new RangeError(
            `Link ${index} has coincident chord endpoints. Shorten its arc span or change the head course.`,
          );
        const rotation: IAutoMovieQuaternion = bakeMotionPathCarry(
          front.rotation,
          front.tangent,
          chord,
        );
        return {
          position: front.point,
          rotation:
            roll === undefined
              ? rotation
              : AutoMovieCoreQuaternion.multiply(
                  rotation,
                  roll(front.distance),
                ),
        };
      },
    );
  };
}
