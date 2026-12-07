import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionJet,
  IAutoMovieLoftSurfaceJet,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineConstruction } from "../../../geometry/AutoMovieEngineConstruction";
import { AutoMovieEngineLoftChain } from "../../../geometry/AutoMovieEngineLoftChain";
import { AutoMovieEngineLoftReliefCompose } from "../../../geometry/AutoMovieEngineLoftReliefCompose";
import type { IStation } from "./IStation";
import { fill } from "./fill";
import { lift } from "./lift";
import { section } from "./section";
import { stationOf } from "./stationOf";

/** Read a jet-carrying chain's jet at a chart point. */
export function at(
  chain: IAutoMovieLoftChain,
  s: number,
  t: number,
): IAutoMovieLoftSurfaceJet {
  if (chain.solid !== undefined) {
    AutoMovieEngineLoftChain.bracket(chain, s);
    const j: IAutoMovieSolidSurface.IJet = chain.solid.surface.jet(s, t);
    return { p: j.p, s: j.u, t: j.v, ss: j.uu, st: j.uv, tt: j.vv };
  }
  // The station's part (its section coefficients and plane with their two
  // station derivatives) is the same for every phase of one jet.
  const station: IStation = stationOf(chain, s);
  const { f }: IStation = station;

  // Section values in the plane: x, z and their phase derivatives at the
  // value, the station slope and the station curvature of the coefficients.
  const n: number = chain.order;
  fill(station, n, t);
  const local: IAutoMovieLoftSectionJet =
    station.native === null
      ? section(station.controls!, n, t)
      : station.native(t);
  const jet: IAutoMovieLoftSurfaceJet = AutoMovieEngineConstruction.loftWorldJet(
    local,
    f,
  );

  // The lift a shape law writes moves points along w = v x u by the station
  // Hermite of its values, quintic where it carries curvatures, as in AutoMovieEngineLoftChain.ring.
  if (station.lift !== undefined) lift(jet, station.lift, n, t);

  // Original native readers and chains add the same reliefs after lift.
  AutoMovieEngineLoftReliefCompose.jet(jet, chain.reliefs ?? [], s, t);
  return jet;
}
