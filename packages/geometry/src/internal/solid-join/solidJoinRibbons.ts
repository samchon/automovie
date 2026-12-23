import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import type { ISolidRailExplainJets } from "../solid-rail/ISolidRailExplainJets";
import { solidRibbonFromJet } from "./solidRibbonFromJet";
import type { IAutoMovieSolidJoin } from "../../geometry/solid/IAutoMovieSolidJoin";
import type { IAutoMovieSolidRail } from "../../geometry/solid/IAutoMovieSolidRail";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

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
  const chord: number = Math.hypot(
    rail.partPoint[0] - rail.hostPoint[0],
    rail.partPoint[1] - rail.hostPoint[1],
    rail.partPoint[2] - rail.hostPoint[2],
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
  const bu0: number = b.u[0];
  const bu1: number = b.u[1];
  const bu2: number = b.u[2];
  const bv0: number = b.v[0];
  const bv1: number = b.v[1];
  const bv2: number = b.v[2];
  const ori: number = host.orientation;
  return {
    success: true,
    value: {
      rail,
      start: solidRibbonFromJet(b, -rail.across[0], -rail.across[1], chord / hostSpeed),
      end: solidRibbonFromJet(a, rail.partAcross[0], rail.partAcross[1], chord / partSpeed),
      outward: [
        (bu1 * bv2 - bu2 * bv1) * ori,
        (bu2 * bv0 - bu0 * bv2) * ori,
        (bu0 * bv1 - bu1 * bv0) * ori,
      ],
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
