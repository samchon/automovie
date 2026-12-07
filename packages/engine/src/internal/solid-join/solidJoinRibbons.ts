import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidJoin,
  IAutoMovieSolidRail,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import { solidRibbonOf } from "./solidRibbonOf";

/**
 * Build host-first and part-last ribbons scaled to their chord.
 *
 * Reads the rail's preimages and both source jets; returns the rail and the
 * host-oriented outward vector. Nonzero cross-speeds remain a premise.
 */
export function solidJoinRibbons(
  part: IAutoMovieSolidSurface,
  host: IAutoMovieSolidSurface,
  rail: IAutoMovieSolidRail.IRail,
): IAutoMovieSolidJoin.IColumn {
  const chord: number = AutoMovieEngineSolidVector.norm(
    AutoMovieEngineSolidVector.sub(rail.partPoint, rail.hostPoint),
  );
  const b: IAutoMovieSolidSurface.IJet = host.jet(rail.host[0], rail.host[1]);
  const hostSpeed: number = AutoMovieEngineSolidVector.norm(
    AutoMovieEngineSolidVector.combine([
      [rail.across[0], b.u],
      [rail.across[1], b.v],
    ]),
  );
  const a: IAutoMovieSolidSurface.IJet = part.jet(rail.s, rail.phi);
  const partSpeed: number = AutoMovieEngineSolidVector.norm(
    AutoMovieEngineSolidVector.combine([
      [rail.partAcross[0], a.u],
      [rail.partAcross[1], a.v],
    ]),
  );
  return {
    rail,
    start: solidRibbonOf(
      host,
      rail.host[0],
      rail.host[1],
      -rail.across[0],
      -rail.across[1],
      chord / hostSpeed,
    ),
    end: solidRibbonOf(
      part,
      rail.s,
      rail.phi,
      rail.partAcross[0],
      rail.partAcross[1],
      chord / partSpeed,
    ),
    outward: AutoMovieEngineSolidVector.cross(b.u, b.v).map(
      (x: number): number => x * host.orientation,
    ) as AutoMovieVector3Tuple,
  };
}
