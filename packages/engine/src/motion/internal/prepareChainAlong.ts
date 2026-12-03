import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionPath } from "../AutoMovieEngineMotionPath";
import type { IAutoMovieEngineMotionChainAlong } from "../IAutoMovieEngineMotionChainAlong";
import { bakeMotionPath } from "./bakeMotionPath";

/**
 * Read the endpoint samples and carry the leading frame onto each chord.
 *
 * Adapted from Godot 7c97c29 (MIT), scene/3d/spline_ik_3d.cpp and
 * scene/3d/path_3d.cpp. Use the prepared path's baked station, frame and tilt
 * conventions. The authored arc offsets prescribe both endpoints directly.
 */
export function prepareChainAlong(
  path: AutoMovieEngineMotionPath.IPrepared,
  head: IAutoMovieEngineMotionChainAlong.IProps["head"],
  twist: IAutoMovieEngineMotionChainAlong.IProps["twist"],
  offsets: readonly prepareChainAlong.IChainLinkOffsets[],
  length: number,
): IAutoMovieEngineMotionChainAlong.ILaid["at"] {
  const { length: pathLength, closed, at } = path;
  const roll: ((distance: number) => IAutoMovieQuaternion) | undefined =
    twist === undefined ? undefined : prepareRoll(twist);
  return (t: number): IAutoMovieRigidTransform[] => {
    const distance: number = head(t);
    if (
      !Number.isFinite(distance) ||
      (!closed && (distance < length || distance > pathLength))
    )
      throw new RangeError(
        `The head distance must be ${closed ? "finite" : `in [${length}, ${pathLength}] metres`}.`,
      );
    // Reduce the head first so a large lap count cannot swallow link offsets.
    const leading: number = closed
      ? AutoMovieEngineMath.positiveModulo(distance, pathLength)
      : distance;
    let trailing: AutoMovieEngineMotionPath.ISample | undefined;
    return offsets.map(
      ({ from, to, sharesPrevious }, index): IAutoMovieRigidTransform => {
        const front: AutoMovieEngineMotionPath.ISample = sharesPrevious
          ? trailing!
          : at(leading - from);
        trailing = at(leading - to);
        const chord: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          front.point,
          trailing.point,
        );
        if (chord.x === 0 && chord.y === 0 && chord.z === 0)
          throw new RangeError(
            `Link ${index} has coincident chord endpoints. Shorten its arc span or change the head course.`,
          );
        const rotation: IAutoMovieQuaternion = bakeMotionPath.carry(
          front.rotation,
          front.tangent,
          chord,
        );
        return {
          position: front.point,
          rotation:
            roll === undefined
              ? rotation
              : AutoMovieEngineQuaternion.multiply(
                  rotation,
                  roll(front.distance),
                ),
        };
      },
    );
  };
}

export namespace prepareChainAlong {
  /** Arc offsets behind the chain head, in metres. */
  export interface IChainLinkOffsets {
    from: number;
    to: number;
    sharesPrevious: boolean;
  }
}

/** Bind the optional station twist to the link's local forward axis. */
function prepareRoll(
  twist: (distance: number) => number,
): (distance: number) => IAutoMovieQuaternion {
  const turn: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
  return (distance: number): IAutoMovieQuaternion => {
    const degrees: number = twist(distance);
    if (!Number.isFinite(degrees))
      throw new RangeError(`Give a finite path twist at ${distance} metres.`);
    return turn(degrees);
  };
}
