import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { IPhysicalBalanceProgramTerms } from "./IPhysicalBalanceProgramTerms";
import { physicalBalanceDiagonal } from "./physicalBalanceDiagonal";
import { physicalBalanceWithBlock } from "./physicalBalanceWithBlock";

export function preparePhysicalBalanceQuadraticTask(
  index: number,
  weight: number,
): (
  terms: IPhysicalBalanceProgramTerms,
  objective: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
) => IPhysicalBalanceProgramTerms {
  const block: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpMatrix =
    physicalBalanceDiagonal(weight);
  return (
    terms: IPhysicalBalanceProgramTerms,
    objective: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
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
