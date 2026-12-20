import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootConnection,
  IAutoMovieHumanFootSource,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { humanFootSourceAt } from "../foot-source/humanFootSourceAt";

/**
 * Intersect the actual ankle section with the foot sagittal plane through its
 * original centre.
 */
export function humanFootConnectionAnkle(
  owner: IAutoMovieHumanFootSource.ISource,
  station: number,
  along: AutoMovieVector3Tuple,
): IAutoMovieHumanFootConnection.IAnkle {
  const frame: IAutoMovieLoftSectionFrame = (
    owner.axis ?? owner.part.axis
  ).at(station);
  const across: AutoMovieVector3Tuple = [along[2], 0, -along[0]];
  const a: number = AutoMovieGeometrySolidVector.dot(frame.u, across);
  const b: number = AutoMovieGeometrySolidVector.dot(frame.v, across);
  if (Math.hypot(a, b) <= 0)
    throw new Error("Ankle and sagittal planes have no unique cut");
  const first: number = Math.atan2(-a, b);
  const source: IAutoMovieHumanFootSource.IStation =
    humanFootSourceAt(owner, station);
  const cuts: IAnkleCut[] = [
    first,
    first + Math.PI,
  ]
    .map((phase: number): { phase: number; point: AutoMovieVector3Tuple } => {
      const local: ReturnType<IAutoMovieHumanFootSource.IStation["phase"]> =
        source.phase(phase);
      const point: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
        frame.origin,
        AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.scale(frame.u, local.p[0]), AutoMovieGeometrySolidVector.scale(frame.v, local.p[1])),
      );
      if (
        Math.abs(AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, frame.origin), across)) > 1e-9
      )
        throw new Error("Ankle sagittal cut misses its actual plane");
      return { phase, point };
    })
    .sort(
      (
        left: { point: AutoMovieVector3Tuple },
        right: { point: AutoMovieVector3Tuple },
      ): number => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(left.point, right.point), along),
    );
  return {
    owner,
    station,
    frame,
    frameJet: (owner.axis ?? owner.part.axis).jet?.(station) ?? null,
    points: [cuts[0]!.point, cuts[1]!.point],
    phases: [cuts[0]!.phase, cuts[1]!.phase],
  };
}

interface IAnkleCut {
  phase: number;
  point: AutoMovieVector3Tuple;
}
