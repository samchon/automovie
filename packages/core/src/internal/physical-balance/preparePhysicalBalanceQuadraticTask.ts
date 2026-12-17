import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { IPhysicalBalanceProgramTerms } from "./IPhysicalBalanceProgramTerms";
import { physicalBalanceDiagonal } from "./physicalBalanceDiagonal";
import { physicalBalanceWithBlock } from "./physicalBalanceWithBlock";

export function preparePhysicalBalanceQuadraticTask(
  index: number,
  weight: number,
): (
  terms: IPhysicalBalanceProgramTerms,
  objective: AutoMovieCorePhysicalPlanarPolygon.IPoint,
) => IPhysicalBalanceProgramTerms {
  const block: AutoMovieCorePhysicalBalanceTypes.IIcpControllerQpMatrix =
    physicalBalanceDiagonal(weight);
  return (
    terms: IPhysicalBalanceProgramTerms,
    objective: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ): IPhysicalBalanceProgramTerms => ({
    quadratic: physicalBalanceWithBlock(terms, index, index, block).quadratic,
    linear: terms.linear.map((value: number, i: number): number =>
      i === index
        ? value + weight * objective.x
        : i === index + 1
          ? value + weight * objective.y
          : value,
    ),
  });
}
