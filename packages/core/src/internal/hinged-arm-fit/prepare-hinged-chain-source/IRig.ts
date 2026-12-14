import type {
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieJointAxes,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IFreeEffectorReader } from "../../motion-kinematics/IFreeEffectorReader";
import type { IHingeCharts } from "../../motion-kinematics/IHingeCharts";
import type { IProximalAngles } from "../../motion-kinematics/IProximalAngles";

/**
 * What a hinged chain's rig alone fixes for its placements: everything
 * `prepareHingedChainSource` reads that no pose, goal or target changes.
 */
export interface IRig {
  /** The mid joint's hinge axis, as its clinical axes declare it. */
  hinge: IAutoMovieJointAxes["flexion"];

  /** The root joint's clinical basis. */
  upperBasis: IAutoMovieJointAxes;

  /** The mid joint's clinical basis. */
  lowerBasis: IAutoMovieJointAxes;

  /** The mid joint's flexion range about its hinge, radians; null for none. */
  range: IAutoMovieHingedChainGeometry["range"] | null;

  /** The swivel geometry of the chain, placed under the root's frame. */
  swivel: (
    upper: IAutoMovieHingedChainGeometry["upper"],
  ) => IAutoMovieHingedArmSwivel.IPrepared;

  /** The root's and the mid joint's angles at a swivel's pose. */
  proximal: IProximalAngles;

  /** The root joint's two Euler charts. */
  upperCharts: IHingeCharts;

  /**
   * The end joint's free angles toward a requested rotation, under the chain
   * a pose places; null where the rig was prepared for no effector rotation.
   */
  effector:
    | ((
        rotation: IAutoMovieQuaternion,
        prepared: Pick<
          IAutoMoviePreparedChainPlant,
          "upper" | "lowerRotation" | "effectorBaseRotation"
        >,
      ) => IFreeEffectorReader)
    | null;
}
