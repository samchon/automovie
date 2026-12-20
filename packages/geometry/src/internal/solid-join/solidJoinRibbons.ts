import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidJoin,
  IAutoMovieSolidRail,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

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
  const chord: number = AutoMovieGeometrySolidVector.norm(
    AutoMovieGeometrySolidVector.sub(rail.partPoint, rail.hostPoint),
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
  const hostSpeed: number = speed(b, rail.across[0], rail.across[1]);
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
  const partSpeed: number = speed(a, rail.partAcross[0], rail.partAcross[1]);
  return {
    success: true,
    value: {
      rail,
      start: solidRibbonFromJet(b, -rail.across[0], -rail.across[1], chord / hostSpeed),
      end: solidRibbonFromJet(a, rail.partAcross[0], rail.partAcross[1], chord / partSpeed),
      outward: AutoMovieGeometrySolidVector.cross(b.u, b.v).map(
        (x: number): number => x * host.orientation,
      ) as AutoMovieVector3Tuple,
    },
  };
}

/** Length of the chart tangent in the supplied direction. */
function speed(j: IAutoMovieSolidSurface.IJet, u: number, v: number): number {
  return Math.hypot(
    u * j.u[0] + v * j.v[0],
    u * j.u[1] + v * j.v[1],
    u * j.u[2] + v * j.v[2],
  );
}
