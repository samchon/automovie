import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Half width of a transverse nasal section in millimetres at a depth
 * below its crest. The hyperbolic bridge and the round tip each meet
 * the same point of the cheek. Their mixture continues along its own
 * tangent before turning back under the skin.
 *
 * @param high Distance from crest to cheek.
 * @param foot Half width at the cheek.
 * @param own Radius controlling the rounding of the bridge.
 * @param tip Share of the tip in this section.
 * @param deep Front radius of the tip.
 * @param broad Transverse radius of the tip, smaller than the foot.
 * @param buried Available run under the cheek.
 */
export function prepareHumanNoseWall(
  high: number, foot: number, own: number, tip: number,
  deep: number, broad: number, buried: number,
): (under: number) => number {
  const radius: number = AutoMovieGeometryMath.hypot(foot, own);
  // Rationalize the hyperbola at a broad crest. Its departure
  // from the axis can be much smaller than either radius.
  const steep: number = high * (radius + own) / (foot * foot);
  const wallRun: number = radius / (foot * steep);
  let join: number = 0;
  let run: number = wallRun;
  if (tip > 0) {
    // In the unit circle the cheek is (p,q), q > 1. The forward
    // tangent point (a,b) satisfies ap + bq = 1 and a² + b² = 1.
    // It stays on the front half even when the cheek is shallower
    // than the equator of the tip.
    const p: number = 1 - high / deep;
    const q: number = foot / broad;
    const square: number = p * p + q * q;
    const a: number = (p + q * Math.sqrt(square - 1)) / square;
    const b: number = (1 - a * p) / q;
    join = deep * (1 - a);
    run = broad * a / (deep * b);
  }
  const tangent: number = wallRun + tip * (run - wallRun);
  return (under: number): number => {
    if (under >= high) {
      const extra: number = tangent * (under - high);
      return foot + extra / (1 + extra / buried);
    }
    const offset: number = under / steep;
    const wall: number = Math.sqrt(offset * (2 * own + offset));
    if (tip === 0) return wall;
    const inside: number = 1 - under / deep;
    const oval: number = under < join
      ? broad * Math.sqrt(1 - inside * inside)
      : foot + (under - high) * run;
    return wall + tip * (oval - wall);
  };
}
