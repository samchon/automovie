import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalRecoveryState,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysicalSupportSole } from "../../physics/AutoMovieEnginePhysicalSupportSole";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";
import { preparePhysicalSupportSoleFrame } from "./preparePhysicalSupportSoleFrame";

export function preparePhysicalSupportSoleFoot(
  profile: IAutoMoviePhysicalProfile,
  bone: string,
  limb: number,
): (
  sense: AutoMovieEnginePhysicalBalanceTypes.ISense,
  state: Readonly<IAutoMoviePhysicalRecoveryState>,
  side: "left" | "right",
) => AutoMovieEnginePhysicalSupportSole.IFoot {
  const frame: (
    sense: AutoMovieEnginePhysicalBalanceTypes.ISense,
    state: Readonly<IAutoMoviePhysicalRecoveryState>,
    at?: IAutoMovieVector3,
  ) => AutoMovieEnginePhysicalPlanarPolygon.IFrame = preparePhysicalSupportSoleFrame(
    profile,
    bone,
    limb,
  );
  return (
    sense: AutoMovieEnginePhysicalBalanceTypes.ISense,
    state: Readonly<IAutoMoviePhysicalRecoveryState>,
    side: "left" | "right",
  ): AutoMovieEnginePhysicalSupportSole.IFoot => {
    const sole: AutoMovieEnginePhysicalPlanarPolygon.IFrame = frame(
      sense,
      state,
    );
    const local: (
      p: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint =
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
            ): AutoMovieEnginePhysicalPlanarPolygon.IPoint => local(p),
          ),
      ),
    };
  };
}
