import type { AutoMovieCorePhysicalDisturbanceFollow } from "../../physics/AutoMovieCorePhysicalDisturbanceFollow";
import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/AutoMovieCorePhysicalPlanarPolygon";
import { preparePlanarPolygonInside } from "../planar-polygon/preparePlanarPolygonInside";
import type { IPhysicalDisturbanceFollowHold } from "./IPhysicalDisturbanceFollowHold";
import { preparePhysicalDisturbanceFollowHold } from "./preparePhysicalDisturbanceFollowHold";
import { preparePhysicalDisturbanceFollowReference } from "./preparePhysicalDisturbanceFollowReference";

export function preparePhysicalDisturbanceFollowSupportFollow(
  support: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  omega: number,
  inside = preparePlanarPolygonInside(support),
): (reference: AutoMovieCorePhysicalDisturbanceForm.IReference) => AutoMovieCorePhysicalDisturbanceFollow.IPreparedFollow {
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
