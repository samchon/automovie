import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionPath } from "../../motion/AutoMovieEngineMotionPath";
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
    prepareShortestArcTurn(AutoMovieEngineVector3.normalize(initialTangent));
  return (u: number, distance: number): AutoMovieEngineMotionPath.ISample => {
    const velocity: IAutoMovieVector3 = cubic.first(u);
    const bend: IAutoMovieVector3 = cubic.second(u);
    const tangent: IAutoMovieVector3 =
      AutoMovieEngineVector3.normalize(velocity);
    const square: number = AutoMovieEngineVector3.dot(velocity, velocity);
    const turn: number = tilted(u) + twistPerMetre * distance;
    const carried: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        turnTo(AutoMovieEngineVector3.normalize(tangent)),
        frame,
      ),
    );
    return {
      distance,
      point: cubic.point(u),
      tangent,
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(carried, roll(turn)),
      ),
      curvature: AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.addScaled(
          bend,
          velocity,
          -AutoMovieEngineVector3.dot(bend, velocity) / square,
        ),
        1 / square,
      ),
    };
  };
}
