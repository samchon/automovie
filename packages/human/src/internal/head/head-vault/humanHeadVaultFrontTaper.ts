import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieHumanHeadLandmarks,
  IAutoMovieHumanHeadLayout,
} from "@automovie/interface";

/**
 * The taper of the cranium's front half, solved from the minimum frontal
 * breadth: the half width there is `width (1 + k u^3)` at the forward share
 * `u` of the front half-length, so the vault passes the frontotemporale at
 * half the input minimum frontal width (Farkas ft-ft) at the glabella's
 * height. A front exponent under 2 would narrow it too, but a super-ellipse
 * under 2 has unbounded curvature at its widest point, the eurion line E
 * whose jet the temple sector copies; the cube leaves the value, slope and
 * curvature at `u = 0` untouched, so E's jet is the symmetric vault's.
 *
 * @param plan The landmark skeleton: glabella and frontotemporale places, the
 *   skull's centre, length and breadth, the vault exponent and the frontal width.
 * @returns `k`, held so the front half's width stays at least a fifth of the vault's.
 */
export function humanHeadVaultFrontTaper(
  plan: IAutoMovieHumanHeadLayout,
): number {
  const m: IAutoMovieHumanHeadLandmarks = plan.landmarks;

  // At the glabella's height the front apex is the glabella and the axis the
  // skull's centre (the neck's lean has left the sections by then).
  const u: number =
    (m.frontal[0] - plan.centre) /
    Math.max(1e-6, m.glabella[0] - plan.centre);
  if (u <= 0 || u >= 1) return 0;
  const v: number = plan.frontalWidth / Math.max(1e-6, plan.breadth / 2);
  const q: number = AutoMovieGeometryMath.pow(
    1 - AutoMovieGeometryMath.pow(u, plan.vault),
    1 / plan.vault,
  );
  return Math.max(-0.8, (v / q - 1) / (u * u * u));
}
