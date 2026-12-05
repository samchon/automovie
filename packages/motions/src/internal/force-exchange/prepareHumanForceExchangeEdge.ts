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
 */

/**
 * A base's extent along a horizontal direction: the distance the centre's
 * floor point travels along it before it leaves the convex hull of the
 * support points, heights ignored; zero outside the hull or for a hull of
 * fewer than three corners.
 */
export function prepareHumanForceExchangeEdge(
  centre: IAutoMovieVector3,
  support: readonly IAutoMovieVector3[],
): (direction: IAutoMovieVector3) => number {
  const hull: IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D()(support);
  if (hull.length < 3) return (): number => 0;
  const edges: readonly IEdge[] = hull.map(
    (a: IAutoMovieVector3, i: number): IEdge => {
      const b: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
      return {
        ex: b.x - a.x,
        ez: b.z - a.z,
        x: a.x - centre.x,
        z: a.z - centre.z,
        // Counter-clockwise hull: the inside is on each edge's left.
        inside: !(
          (b.x - a.x) * (centre.z - a.z) - (b.z - a.z) * (centre.x - a.x) <
          0
        ),
      };
    },
  );
  if (edges.some((edge: IEdge): boolean => !edge.inside))
    return (): number => 0;
  return (direction: IAutoMovieVector3): number => {
    let nearest: number = Number.POSITIVE_INFINITY;
    for (const { ex, ez, x, z } of edges) {
      const denominator: number = direction.x * ez - direction.z * ex;
      if (Math.abs(denominator) <= Number.EPSILON) continue;
      const along: number = (x * ez - z * ex) / denominator;
      const u: number = (x * direction.z - z * direction.x) / denominator;
      if (along > 0 && u >= 0 && u <= 1) nearest = Math.min(nearest, along);
    }
    return nearest < Infinity ? nearest : 0;
  };
}

/**
 * An edge of the hull: its run, its first corner from the centre, and whether
 * the centre lies on its inside.
 */
interface IEdge {
  ex: number;
  ez: number;
  x: number;
  z: number;
  inside: boolean;
}
