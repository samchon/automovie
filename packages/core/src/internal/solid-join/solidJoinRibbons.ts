import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidJoin,
  IAutoMovieSolidRail,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/solid/AutoMovieCoreSolidVector";
import type { ISolidRailExplainJets } from "../solid-rail/ISolidRailExplainJets";
import { solidRibbonFromJet } from "./solidRibbonFromJet";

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
  jets?: Readonly<ISolidRailExplainJets>,
): IAutoMovieResult<IAutoMovieSolidJoin.IColumn, IAutoMovieGeometryError, null> {
  const chord: number = AutoMovieCoreSolidVector.norm(
    AutoMovieCoreSolidVector.sub(rail.partPoint, rail.hostPoint),
  );
  let b: IAutoMovieSolidSurface.IJet;
  if (jets !== undefined && jets.host !== null) {
    b = jets.host;
  } else {
    const base: ReturnType<IAutoMovieSolidSurface["jet"]> = host.jet(
      rail.host[0],
      rail.host[1],
    );
    if (!base.success) return base;
    b = base.value;
  }
  const hostSpeed: number = AutoMovieCoreSolidVector.norm(
    AutoMovieCoreSolidVector.combine([
      [rail.across[0], b.u],
      [rail.across[1], b.v],
    ]),
  );
  let a: IAutoMovieSolidSurface.IJet;
  if (jets !== undefined && jets.part !== null) {
    a = jets.part;
  } else {
    const attached: ReturnType<IAutoMovieSolidSurface["jet"]> = part.jet(
      rail.s,
      rail.phi,
    );
    if (!attached.success) return attached;
    a = attached.value;
  }
  const partSpeed: number = AutoMovieCoreSolidVector.norm(
    AutoMovieCoreSolidVector.combine([
      [rail.partAcross[0], a.u],
      [rail.partAcross[1], a.v],
    ]),
  );
  return {
    success: true,
    value: {
      rail,
      start: solidRibbonFromJet(b, -rail.across[0], -rail.across[1], chord / hostSpeed),
      end: solidRibbonFromJet(a, rail.partAcross[0], rail.partAcross[1], chord / partSpeed),
      outward: AutoMovieCoreSolidVector.cross(b.u, b.v).map(
        (x: number): number => x * host.orientation,
      ) as AutoMovieVector3Tuple,
    },
  };
}
