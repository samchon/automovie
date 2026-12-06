import { AutoMovieEnginePolarSector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanArmTube, IAutoMovieHumanSeamKnot } from "@automovie/interface";
import { HUMAN_ARM_GUIDES_ANGLES } from "../arm-guides/HUMAN_ARM_GUIDES_ANGLES";
import { humanSeamKnotAssemble } from "../../seam/seam-knot/humanSeamKnotAssemble";
import { humanSeamPublish } from "../../seam/seam/humanSeamPublish";

/**
 * The world control points of the tube's own section at a walk length, a
 * uniform periodic cubic B-spline of `count` control points in the phase
 * `theta`, assembled from its guides and sectors
 * (`AutoMovieHumanSeamKnot.assemble`): each guide, at the knot of its
 * angle, writes its published jet (point, tangent, curvature) exactly, and
 * each sector's own knots come from its curve.
 *
 * @param count Control points, a multiple of the guides' count.
 */
export function humanArmTubeControls(
  tube: IAutoMovieHumanArmTube.ITube,
  s: number,
  count: number,
): AutoMovieVector3Tuple[] {
  const knots: number = count / HUMAN_ARM_GUIDES_ANGLES.length;
  if (!Number.isInteger(knots))
    throw new Error(
      `An arm section of ${count} control points cannot hold its guides at knots`,
    );
  const radius = tube.prepareRadius(s);
  function jet(theta: number): IAutoMovieHumanSeamKnot.Jet {
    return AutoMovieEnginePolarSector.point(radius(theta), theta);
  }
  const guides: IAutoMovieHumanSeamKnot.IGuide[] =
    HUMAN_ARM_GUIDES_ANGLES.map(
      (angle: number, j: number): IAutoMovieHumanSeamKnot.IGuide => {
        const [p, d1, d2] = jet(angle);
        const published = humanSeamPublish(p, d1, d2);
        return {
          knot: j * knots,
          jet: published,
          speed: Math.hypot(d1[0]!, d1[1]!),
          acceleration:
            d2[0]! * published.tangent[0]! + d2[1]! * published.tangent[1]!,
        };
      },
    );
  const sectors: IAutoMovieHumanSeamKnot.ISector[] =
    HUMAN_ARM_GUIDES_ANGLES.map(
      (_: number, j: number): IAutoMovieHumanSeamKnot.ISector => ({
        name: `arm sector ${j}`,
        jet,
      }),
    );
  const flat: number[] = humanSeamKnotAssemble(
    count,
    guides,
    sectors,
  );
  const c: AutoMovieVector3Tuple = tube.axis.at(s);
  const [f, g] = tube.frame(s);
  return Array.from(
    { length: count },
    (_: unknown, m: number): AutoMovieVector3Tuple => {
      const x: number = flat[m]!;
      const z: number = flat[count + m]!;
      return [
        c[0] + x * f[0] + z * g[0],
        c[1] + x * f[1] + z * g[1],
        c[2] + x * f[2] + z * g[2],
      ];
    },
  );
}
