import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionPath } from "../../motion/trajectory/AutoMovieCoreMotionPath";
import { prepareShortestArcTurn } from "../rotation/prepareShortestArcTurn";
import type { ILeafSample } from "./ILeafSample";
import type { IPathLeaf as IBakeMotionPathPathLeaf } from "./bake-motion-path/IPathLeaf";
import type { IPreparedCubic as IBakeMotionPathPreparedCubic } from "./bake-motion-path/IPreparedCubic";

export function prepareLeafSample(
  leaf: IBakeMotionPathPathLeaf,
  cubic: IBakeMotionPathPreparedCubic,
  tilted: (u: number) => number,
  twistPerMetre: number,
  roll: (degrees: number) => IAutoMovieQuaternion,
): ILeafSample {
  const { frame, tangent: initialTangent }: IBakeMotionPathPathLeaf = leaf;
  const turnTo: (to: IAutoMovieVector3) => IAutoMovieQuaternion =
    prepareShortestArcTurn(AutoMovieCoreVector3.normalize(initialTangent));
  return (u: number, distance: number): AutoMovieCoreMotionPath.ISample => {
    const velocity: IAutoMovieVector3 = cubic.first(u);
    const bend: IAutoMovieVector3 = cubic.second(u);
    const tangent: IAutoMovieVector3 =
      AutoMovieCoreVector3.normalize(velocity);
    const square: number = AutoMovieCoreVector3.dot(velocity, velocity);
    const turn: number = tilted(u) + twistPerMetre * distance;
    const carried: IAutoMovieQuaternion = AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(
        turnTo(AutoMovieCoreVector3.normalize(tangent)),
        frame,
      ),
    );
    return {
      distance,
      point: cubic.point(u),
      tangent,
      rotation: AutoMovieCoreQuaternion.normalize(
        AutoMovieCoreQuaternion.multiply(carried, roll(turn)),
      ),
      curvature: AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.addScaled(
          bend,
          velocity,
          -AutoMovieCoreVector3.dot(bend, velocity) / square,
        ),
        1 / square,
      ),
    };
  };
}
