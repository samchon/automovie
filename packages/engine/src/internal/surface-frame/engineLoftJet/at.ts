import type {
  IAutoMovieGeometryError,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionJet,
  IAutoMovieLoftSurfaceJet,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineConstruction } from "../../../geometry/AutoMovieEngineConstruction";
import { AutoMovieEngineLoftCapSource } from "../../../geometry/AutoMovieEngineLoftCapSource";
import { AutoMovieEngineLoftReliefCompose } from "../../../geometry/AutoMovieEngineLoftReliefCompose";
import type { IStation } from "./IStation";
import { fill } from "./fill";
import { lift } from "./lift";
import { section } from "./section";
import { stationOf } from "./stationOf";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";

/** Read a jet-carrying chain's jet at a chart point. */
export function at(
  chain: IAutoMovieLoftChain,
  s: number,
  t: number,
): IAutoMovieResult<IAutoMovieLoftSurfaceJet, IAutoMovieGeometryError, null> {
  const [first, last] = AutoMovieEngineLoftCapSource.bounds(chain);
  if (s < first || s > last)
    return refuseGeometry("surface", `The requested jet is outside the loft's owned original domain.`, {
      path: "$input.s",
      value: s,
    });
  if (chain.solid !== undefined) {
    const result = chain.solid.surface.jet(s, t);
    if (!result.success) return result;
    const j: IAutoMovieSolidSurface.IJet = result.value;
    return { success: true, value: { p: j.p, s: j.u, t: j.v, ss: j.uu, st: j.uv, tt: j.vv } };
  }
  // The station's part (its section coefficients and plane with their two
  // station derivatives) is the same for every phase of one jet.
  const prepared = stationOf(chain, s);
  if (!prepared.success) return prepared;
  const station: IStation = prepared.value;
  const { f }: IStation = station;

  // Section values in the plane: x, z and their phase derivatives at the
  // value, the station slope and the station curvature of the coefficients.
  const n: number = chain.order;
  fill(station, n, t);
  const source = station.native?.(t);
  if (source?.success === false) return source;
  const local: IAutoMovieLoftSectionJet =
    source?.value ?? section(station.controls!, n, t);
  const jet: IAutoMovieLoftSurfaceJet = AutoMovieEngineConstruction.loftWorldJet(
    local,
    f,
  );

  // The lift a shape law writes moves points along w = v x u by the station
  // Hermite of its values, quintic where it carries curvatures, as in AutoMovieEngineLoftChain.ring.
  if (station.lift !== undefined) lift(jet, station.lift, n, t);

  // Original native readers and chains add the same reliefs after lift.
  const relief = AutoMovieEngineLoftReliefCompose.jet(jet, chain.reliefs ?? [], s, t);
  return relief.success ? { success: true, value: jet } : relief;
}
