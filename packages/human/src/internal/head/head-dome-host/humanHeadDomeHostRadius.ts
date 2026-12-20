import { AutoMovieCoreLoftSectionNative } from "@automovie/core";
import { AutoMovieGeometryLoftViewRead, AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieHumanHeadDomeHost,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftSectionPhase,
} from "@automovie/interface";

import { humanCalibratedSection } from "../../result/humanCalibratedSection";
import { humanResultReason } from "../../result/humanResultReason";

/**
 * Original transverse curvature in the supplied query point's radial
 * direction.
 *
 * @param host Actual parent source, original station, plane and supplied
 *   query point.
 * @returns Native transverse radius in calibration mm.
 */
export function humanHeadDomeHostRadius(
  host: IAutoMovieHumanHeadDomeHost.IHost,
): number {
  const inputsResult = AutoMovieGeometryLoftViewRead.values(
    host.source,
    host.station,
  );
  if (!inputsResult.success)
    throw new Error(`Dome parent ${host.part.name}: ${humanResultReason(inputsResult)}`);
  const inputs = inputsResult.value;
  const frame: IAutoMovieLoftSectionFrame = host.frame;
  const local: [number, number] = [frame.u, frame.v].map(
    (direction: [number, number, number]): number =>
      direction.reduce(
        (sum: number, value: number, i: number): number =>
          sum + value * (host.point[i]! - frame.origin[i]!),
        0,
      ),
  ) as [number, number];
  const read: IAutoMovieLoftSectionPhase = humanCalibratedSection(AutoMovieCoreLoftSectionNative.phase(inputs))(
    Math.atan2(local[1], local[0]),
  );
  const speed: number = Math.hypot(...read.t);
  const turn: number = Math.abs(
    read.t[0] * read.tt[1] - read.t[1] * read.tt[0],
  );
  const radius: number = AutoMovieGeometryMath.pow(speed, 3) / turn;
  if (radius <= 0 || Math.abs(radius) === Infinity)
    throw new Error(
      `Dome parent ${host.part.name} has no positive transverse curvature`,
    );
  return radius;
}
