import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalRecoveryState,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalSupportSole } from "../../physics/contact/AutoMovieCorePhysicalSupportSole";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";
import { preparePhysicalSupportSoleFrame } from "./preparePhysicalSupportSoleFrame";

export function preparePhysicalSupportSoleFoot(
  profile: IAutoMoviePhysicalProfile,
  bone: string,
  limb: number,
): (
  sense: AutoMovieCorePhysicalBalanceTypes.ISense,
  state: Readonly<IAutoMoviePhysicalRecoveryState>,
  side: "left" | "right",
) => AutoMovieCorePhysicalSupportSole.IFoot {
  const frame: (
    sense: AutoMovieCorePhysicalBalanceTypes.ISense,
    state: Readonly<IAutoMoviePhysicalRecoveryState>,
    at?: IAutoMovieVector3,
  ) => AutoMovieCorePhysicalPlanarPolygon.IFrame = preparePhysicalSupportSoleFrame(
    profile,
    bone,
    limb,
  );
  return (
    sense: AutoMovieCorePhysicalBalanceTypes.ISense,
    state: Readonly<IAutoMoviePhysicalRecoveryState>,
    side: "left" | "right",
  ): AutoMovieCorePhysicalSupportSole.IFoot => {
    const sole: AutoMovieCorePhysicalPlanarPolygon.IFrame = frame(sense, state);
    const local: (
      p: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
    ) => AutoMovieCorePhysicalPlanarPolygon.IPoint =
      preparePlanarPolygonLocal(sole);
    return {
      bone,
      side,
      frame: sole,
      polygon: planarPolygonHull(
        sense
          .footprint(limb, state)
          .points.map(
            (
              p: IAutoMovieVector3,
            ): AutoMovieCorePhysicalPlanarPolygon.IPoint => local(p),
          ),
      ),
    };
  };
}
