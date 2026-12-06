import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionBandProfile64,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import type { IConstructionSplitBandSectionsResultItem } from "./IConstructionSplitBandSectionsResultItem";
import { constructionSplitBandClamped } from "./constructionSplitBandClamped";
import { weightConstructionSplitBand } from "./weightConstructionSplitBand";

/**
 * Build a profiled band's interior cross sections, in increasing share.
 *
 * At each share a profile names (`IAutoMovieConstructionBandProfile64`),
 * each column's plain-band point moves along the inward unit normal by the
 * windowed sum of profile depths, with the depth's own slope and bend. The
 * normal's turn is left out of the derivatives, so the strip stays a C2
 * piecewise quintic and its rails keep their 2-jets. `plain` runs station 0
 * to `L` mm from loop to rail; the `n` columns sit at clocks `2 pi k / n`;
 * `normals` defaults to the plain band.
 */
export function constructionSplitBandSections(
  plain: IAutoMovieSolidSurface,
  L: number,
  n: number,
  profiles: readonly IAutoMovieConstructionBandProfile64[],
  normals: IAutoMovieSolidSurface = plain,
): IConstructionSplitBandSectionsResultItem[] {
  const shares: number[] = [
    ...new Set(
      profiles.flatMap((p: IAutoMovieConstructionBandProfile64): number[] =>
        p.knots.map((k: [number, number]): number => k[0]),
      ),
    ),
  ].sort((a: number, b: number): number => a - b);
  const depths: ((t: number) => [number, number, number])[] = profiles.map(
    (
      p: IAutoMovieConstructionBandProfile64,
    ): ((t: number) => [number, number, number]) =>
      constructionSplitBandClamped(
        [0, ...p.knots.map((k: [number, number]): number => k[0]), 1],
        [0, ...p.knots.map((k: [number, number]): number => k[1]), 0],
      ),
  );
  return shares.map(
    (
      t: number,
    ): {
      t: number;
      jets: [
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
      ][];
    } => ({
      t,
      jets: Array.from(
        { length: n },
        (
          _: unknown,
          k: number,
        ): [
          AutoMovieVector3Tuple,
          AutoMovieVector3Tuple,
          AutoMovieVector3Tuple,
        ] => {
          const c: number = (2 * Math.PI * k) / n;
          const jet: IAutoMovieSolidSurface.IJet = plain.jet(t * L, c);
          const p: AutoMovieVector3Tuple = [jet.p[0], jet.p[1], jet.p[2]];
          const d1: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
            [jet.u[0], jet.u[1], jet.u[2]],
            L,
          );
          const d2: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
            [jet.uu[0], jet.uu[1], jet.uu[2]],
            L * L,
          );
          const carrier: IAutoMovieSolidSurface.IJet =
            normals === plain ? jet : normals.jet(t * L, c);
          const normal: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(
            AutoMovieEngineSolidVector.scale(AutoMovieEngineSolidVector.cross(carrier.u, carrier.v), normals.orientation),
          );
          let depth: [number, number, number] = [0, 0, 0];
          profiles.forEach(
            (
              profile: IAutoMovieConstructionBandProfile64,
              i: number,
            ): void => {
              const w: number = weightConstructionSplitBand(c, profile);
              const [v, s, b]: [number, number, number] = depths[i]!(t);
              depth = [depth[0] + w * v, depth[1] + w * s, depth[2] + w * b];
            },
          );
          if (normal === null) return [p, d1, d2];
          return [
            AutoMovieEngineSolidVector.sub(p, AutoMovieEngineSolidVector.scale(normal, depth[0])),
            AutoMovieEngineSolidVector.sub(d1, AutoMovieEngineSolidVector.scale(normal, depth[1])),
            AutoMovieEngineSolidVector.sub(d2, AutoMovieEngineSolidVector.scale(normal, depth[2])),
          ];
        },
      ),
    }),
  );
}
