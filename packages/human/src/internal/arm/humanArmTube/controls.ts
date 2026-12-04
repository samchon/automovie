import { AutoMovieEnginePolarSector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanArmTube, IAutoMovieHumanSeamKnot } from "@automovie/interface";
import { AutoMovieHumanSeam } from "../../../lofting/AutoMovieHumanSeam";
import { AutoMovieHumanSeamKnot } from "../../../lofting/AutoMovieHumanSeamKnot";
import { AutoMovieHumanArmGuides } from "../../../generation/AutoMovieHumanArmGuides";

export function controls(
  tube: IAutoMovieHumanArmTube.ITube,
  s: number,
  count: number,
): AutoMovieVector3Tuple[] {
  const knots: number = count / AutoMovieHumanArmGuides.ANGLES.length;
  if (!Number.isInteger(knots))
    throw new Error(
      `An arm section of ${count} control points cannot hold its guides at knots`,
    );
  const radius = tube.prepareRadius(s);
  function jet(theta: number): IAutoMovieHumanSeamKnot.Jet {
    return AutoMovieEnginePolarSector.point(radius(theta), theta);
  }
  const guides: IAutoMovieHumanSeamKnot.IGuide[] =
    AutoMovieHumanArmGuides.ANGLES.map(
      (angle: number, j: number): IAutoMovieHumanSeamKnot.IGuide => {
        const [p, d1, d2] = jet(angle);
        const published = AutoMovieHumanSeam.publish(p, d1, d2);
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
    AutoMovieHumanArmGuides.ANGLES.map(
      (_: number, j: number): IAutoMovieHumanSeamKnot.ISector => ({
        name: `arm sector ${j}`,
        jet,
      }),
    );
  const flat: number[] = AutoMovieHumanSeamKnot.assemble(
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
