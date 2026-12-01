import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * The mechanics of a force exchanged through grips, behind
 * `AutoMovieMotionHumanForce`: a base's extent, the pendulum drawn by a pull,
 * the swing over a fulcrum, a pull's sustained records, and a pulled body's
 * answer (resisted, drawn, thrown) built from one tip of the whole body about
 * its ankles.
 *
 * - **Off-balancing.** The partner is a linear inverted pendulum of its own
 *   mass `M` and eigenfrequency `ω = sqrt(g / l)` (Hof, Gazendam and Sinke
 *   2005). A constant horizontal pull `F` from rest gives `x(t) = (F / M
 *   ω²)(cosh ωt - 1)` along the pull, and the extrapolated centre leaves the
 *   base `e` from the centre at `T = ln(1 + e M ω² / F) / ω`.
 * - **Resistance.** The pull at grip height `h` shifts the centre of pressure
 *   `F h / (M g)` toward the pull (static moment balance); the body leans back
 *   by that shift while it stays inside the base behind.
 * - **Throw.** Once the base is broken, the body turns about the thrower's
 *   fulcrum as a rigid body, `I φ'' = M g r sin φ + τ`, from the momentum the
 *   pull left, until its centre comes level with the fulcrum (`φ = π / 2`),
 *   then flies on the parabola with its angular momentum kept until its lowest
 *   joint reaches the floor.
 *
 * Standing with the feet side by side, the centre moves along the facing by
 * the whole body's tip about the ankles, and across it by the pelvis carried
 * sideways over the planted legs (Winter 1995, "Human balance and posture
 * control during standing and walking", Gait Posture 3:193).
 *
 * The pull, the break and the resistance are closed forms; the swing and the
 * flight are the physical phases, integrated once per answer and read by time.
 * An answer is memoized per context and start, so the reader and the commands
 * that share it solve it once.
 */

/*
 * A base's extent along a horizontal direction: the distance the centre's
 * floor point travels along it before it leaves the convex hull of the
 * support points, heights ignored; zero outside the hull or for a hull of
 * fewer than three corners.
 */
export function humanForceExchangeEdge(
  centre: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  support: readonly IAutoMovieVector3[],
): number {
  const hull: IAutoMovieVector3[] = AutoMovieEngineMath.convexHull2D(support);
  if (hull.length < 3) return 0;
  let nearest: number = Number.POSITIVE_INFINITY;
  let inside: boolean = true;
  for (let i: number = 0; i < hull.length; i++) {
    const a: IAutoMovieVector3 = hull[i]!;
    const b: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
    const ex: number = b.x - a.x;
    const ez: number = b.z - a.z;

    // Counter-clockwise hull: the inside is on each edge's left.
    const side: number = ex * (centre.z - a.z) - ez * (centre.x - a.x);
    if (side < 0) inside = false;
    const denominator: number = direction.x * ez - direction.z * ex;
    if (Math.abs(denominator) <= Number.EPSILON) continue;
    const t: number =
      ((a.x - centre.x) * ez - (a.z - centre.z) * ex) / denominator;
    const u: number =
      ((a.x - centre.x) * direction.z - (a.z - centre.z) * direction.x) /
      denominator;
    if (t > 0 && u >= 0 && u <= 1) nearest = Math.min(nearest, t);
  }
  return inside && nearest < Infinity ? nearest : 0;
}
