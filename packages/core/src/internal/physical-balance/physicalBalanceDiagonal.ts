import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";

export function physicalBalanceDiagonal(
  value: number,
): AutoMovieCorePhysicalBalanceTypes.IIcpControllerQpMatrix {
  return [
    [value, 0],
    [0, value],
  ];
}
