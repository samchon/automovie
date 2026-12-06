import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";

export function physicalBalanceDiagonal(
  value: number,
): AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpMatrix {
  return [
    [value, 0],
    [0, value],
  ];
}
