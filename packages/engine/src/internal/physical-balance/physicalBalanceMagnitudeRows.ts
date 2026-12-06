import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

export function physicalBalanceMagnitudeRows(
  maximum: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpInput["maximum"],
): AutoMovieEnginePhysics.ISolveDenseActiveSetRow[] {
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
    (row: AutoMovieEnginePhysics.ISolveDenseActiveSetRow): boolean =>
      row.b !== Infinity,
  );
}
