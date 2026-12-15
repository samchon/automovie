import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";

export function physicalBalanceMagnitudeRows(
  maximum: AutoMovieCorePhysicalBalanceTypes.IIcpControllerQpInput["maximum"],
): AutoMovieCorePhysics.ISolveDenseActiveSetRow[] {
  const x: number = Math.abs(maximum.x);
  const y: number = Math.abs(maximum.y);
  if (x === Infinity && y === Infinity) return [];
  const [[m00, m01], [m10, m11]] = maximum.transform;
  return [
    { a: [m00, m01, m00, m01], b: x },
    { a: [m10, m11, m10, m11], b: y },
    { a: [-m00, -m01, -m00, -m01], b: x },
    { a: [-m10, -m11, -m10, -m11], b: y },
  ].filter(
    (row: AutoMovieCorePhysics.ISolveDenseActiveSetRow): boolean =>
      row.b !== Infinity,
  );
}
