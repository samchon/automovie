import {
  AutoMovieEngineConstructionPortCurve,
  AutoMovieEngineLoftViewFullSource,
  AutoMovieEngineSolidVector,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftViewFullSource,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { AutoMovieHumanF1BreastProjection } from "../../../generation/AutoMovieHumanF1BreastProjection";

/** Read the same angular correspondence as the mammary port. */
export function humanF1BreastProjectionChords(
  attachment: AutoMovieHumanF1BreastProjection.IAttachment,
  count: number,
): AutoMovieVector3Tuple[] | null {
  const { trunk, breast, loop, rail } = attachment;
  const chest: IAutoMovieLoftViewFullSource.IReader = AutoMovieEngineLoftViewFullSource.create(
    trunk,
  );
  const mound: IAutoMovieLoftViewFullSource.IReader = AutoMovieEngineLoftViewFullSource.create(
    breast,
  );
  const station: number = mound.domain[0] + rail;
  const ring: (phase: number) => AutoMovieVector3Tuple = mound.pointAt(station);
  const skin: AutoMovieVector3Tuple[] = AutoMovieEngineConstructionPortCurve.chart(loop, count).addresses.map(
    ([s, t]): AutoMovieVector3Tuple => chest.point(s, t),
  );
  const surface: IAutoMovieSolidSurface = {
    name: breast.name,
    orientation: 1,
    point: (s: number, t: number): AutoMovieVector3Tuple =>
      s === station ? ring(t) : mound.point(s, t),
    jet: mound.jet,
  };
  const phases = AutoMovieEngineConstructionPortCurve.correspondence(
    { surface, station, into: 1 },
    skin,
    "angle",
  );
  return phases.success
    ? skin.map((p, k): AutoMovieVector3Tuple =>
        AutoMovieEngineSolidVector.sub(ring(phases.value[k]!), p),
      )
    : null;
}
