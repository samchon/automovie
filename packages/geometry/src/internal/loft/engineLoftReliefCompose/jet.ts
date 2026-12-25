import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";
import type { IAutoMovieLoftSurfaceJet } from "../../../geometry/loft/IAutoMovieLoftSurfaceJet";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { bearing } from "../engineLoftRelief/bearing";
import { direction } from "../engineLoftRelief/direction";
import { jet as reliefJet } from "../engineLoftRelief/jet";

/** Add every relief's displacement jet to a surface jet in place. */
export function jet(
  target: IAutoMovieLoftSurfaceJet,
  reliefs: readonly IAutoMovieLoftRelief[],
  s: number,
  t: number,
): IAutoMovieResult<null, IAutoMovieGeometryError> {
  if (reliefs.length === 0) return { success: true, value: null };
  const value: IAutoMovieLoftSurfaceJet = { ...target };
  for (const relief of reliefs) {
    const h: number[] = reliefJet(relief, s, t);
    if (h.every((x: number): boolean => x === 0)) continue;
    if (relief.bearing !== undefined) {
      // A direction field varies along the station as well: the product rule over `h e` with every partial of `e`.
      const field: ReturnType<typeof bearing> = bearing(relief, s, t);
      if (!field.success) return field;
      const {
        direction: e,
        station: es,
        phase: et,
        stationSecond: ess,
        stationPhase: est,
        phaseSecond: ett,
      } = field.value;
      value.p =
        AutoMovieGeometrySolidVector.sum(value.p, AutoMovieGeometrySolidVector.scale(e, h[0]!));
      value.s =
        AutoMovieGeometrySolidVector.sum(value.s, AutoMovieGeometrySolidVector.scale(e, h[1]!), AutoMovieGeometrySolidVector.scale(es, h[0]!));
      value.t =
        AutoMovieGeometrySolidVector.sum(value.t, AutoMovieGeometrySolidVector.scale(e, h[2]!), AutoMovieGeometrySolidVector.scale(et, h[0]!));
      value.ss = AutoMovieGeometrySolidVector.sum(
        value.ss,
        AutoMovieGeometrySolidVector.scale(e, h[3]!),
        AutoMovieGeometrySolidVector.scale(es, 2 * h[1]!),
        AutoMovieGeometrySolidVector.scale(ess, h[0]!),
      );
      value.st = AutoMovieGeometrySolidVector.sum(
        value.st,
        AutoMovieGeometrySolidVector.scale(e, h[4]!),
        AutoMovieGeometrySolidVector.scale(et, h[1]!),
        AutoMovieGeometrySolidVector.scale(es, h[2]!),
        AutoMovieGeometrySolidVector.scale(est, h[0]!),
      );
      value.tt = AutoMovieGeometrySolidVector.sum(
        value.tt,
        AutoMovieGeometrySolidVector.scale(e, h[5]!),
        AutoMovieGeometrySolidVector.scale(et, 2 * h[2]!),
        AutoMovieGeometrySolidVector.scale(ett, h[0]!),
      );
      continue;
    }
    const [e, e1, e2]: [
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
    ] = direction(relief, t);
    value.p =
      AutoMovieGeometrySolidVector.sum(value.p, AutoMovieGeometrySolidVector.scale(e, h[0]!));
    value.s =
      AutoMovieGeometrySolidVector.sum(value.s, AutoMovieGeometrySolidVector.scale(e, h[1]!));
    value.t =
      AutoMovieGeometrySolidVector.sum(AutoMovieGeometrySolidVector.sum(value.t, AutoMovieGeometrySolidVector.scale(e, h[2]!)), AutoMovieGeometrySolidVector.scale(e1, h[0]!));
    value.ss =
      AutoMovieGeometrySolidVector.sum(value.ss, AutoMovieGeometrySolidVector.scale(e, h[3]!));
    value.st =
      AutoMovieGeometrySolidVector.sum(AutoMovieGeometrySolidVector.sum(value.st, AutoMovieGeometrySolidVector.scale(e, h[4]!)), AutoMovieGeometrySolidVector.scale(e1, h[1]!));
    value.tt = AutoMovieGeometrySolidVector.sum(
      AutoMovieGeometrySolidVector.sum(AutoMovieGeometrySolidVector.sum(value.tt, AutoMovieGeometrySolidVector.scale(e, h[5]!)), AutoMovieGeometrySolidVector.scale(e1, 2 * h[2]!)),
      AutoMovieGeometrySolidVector.scale(e2, h[0]!),
    );
  }
  Object.assign(target, value);
  return { success: true, value: null };
}
