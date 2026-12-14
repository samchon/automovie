import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/AutoMovieCorePhysicalBalanceTypes";

export function physicalBalanceDiagonal(
  value: number,
): AutoMovieCorePhysicalBalanceTypes.IIcpControllerQpMatrix {
  return [
    [value, 0],
    [0, value],
  ];
}
