import type { IHumanTrunkLengthNeckTop } from "./IHumanTrunkLengthNeckTop";

/**
 * Evaluate the bilateral phase-symmetric oblique neck-top station `s_top(phaseRad)`
 * using C2 quintic smoothstep ramps between `front`, the lateral ear band `side`,
 * and `back` (`Derived`).
 */
export function evaluateHumanNeckTopStation(
  phaseRad: number,
  neckTop: IHumanTrunkLengthNeckTop,
): number {
  const [from, to]: readonly [number, number] = neckTop.flat;
  if (from <= 0 || to <= from || to >= Math.PI)
    throw new Error("neck top flat band must satisfy 0 < flat[0] < flat[1] < pi");
  const a: number = Math.abs(
    Math.atan2(Math.sin(phaseRad), Math.cos(phaseRad)),
  );
  if (a <= from)
    return neckTop.front + (neckTop.side - neckTop.front) * quintic(a / from);
  if (a <= to) return neckTop.side;
  return (
    neckTop.side +
    (neckTop.back - neckTop.side) * quintic((a - to) / (Math.PI - to))
  );
}

function quintic(x: number): number {
  return x * x * x * (10 + x * (-15 + 6 * x));
}
