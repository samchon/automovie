import type { AutoMovieEnginePhysicalDisturbanceFollow } from "../../physics/AutoMovieEnginePhysicalDisturbanceFollow";
import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { preparePlanarPolygonInside } from "../planar-polygon/preparePlanarPolygonInside";
import type { IPhysicalDisturbanceFollowHold } from "./IPhysicalDisturbanceFollowHold";
import { preparePhysicalDisturbanceFollowHold } from "./preparePhysicalDisturbanceFollowHold";
import { preparePhysicalDisturbanceFollowReference } from "./preparePhysicalDisturbanceFollowReference";

export function preparePhysicalDisturbanceFollowSupportFollow(
  support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  omega: number,
  inside = preparePlanarPolygonInside(support),
): (reference: AutoMovieEnginePhysicalDisturbanceForm.IReference) => AutoMovieEnginePhysicalDisturbanceFollow.IPreparedFollow {
  const hold: IPhysicalDisturbanceFollowHold | undefined =
    support.length < 3
      ? undefined
      : preparePhysicalDisturbanceFollowHold(support, omega, inside);
  return (reference) => preparePhysicalDisturbanceFollowReference(
    reference,
    omega,
    hold,
  );
}
