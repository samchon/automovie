import { AutoMovieEngineSolidVector } from "@automovie/engine";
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
 *
 * @evidence contracts/common.md#principled-implementation The original polar direction solves the plane equation dot(u,a)*cos(phi)+dot(v,a)*sin(phi)=0, and the native field supplies both complete-section points.
 * @evidence contracts/common.md#clear-and-simple-design Retains the same generating owner, station, frame, available frame jets and phases; a regional owner does not assert completed proximal geometry.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not transfer independent ankle width, a global roof or a box reconstructed from four numbers.
 * @evidence contracts/common.md#meaningful-documentation Identifies this as a sagittal transfer, not identity of all foot and ankle boundary phases.
 * @evidence contracts/performance.md#efficient-algorithms One station preparation and two native readings use fixed work.
 * @evidence contracts/performance.md#reuse-equivalent-work Both points use the identical station field and original frame.
 * @evidence contracts/performance.md#bound-retention-and-release-resources A definition owns the fixed-size result and its borrowed generating capability; no full-parent solve is triggered by a regional contact.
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
  const a: number = AutoMovieEngineSolidVector.dot(frame.u, across);
  const b: number = AutoMovieEngineSolidVector.dot(frame.v, across);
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
      const point: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
        frame.origin,
        AutoMovieEngineSolidVector.add(AutoMovieEngineSolidVector.scale(frame.u, local.p[0]), AutoMovieEngineSolidVector.scale(frame.v, local.p[1])),
      );
      if (Math.abs(AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(point, frame.origin), across)) > 1e-9)
        throw new Error("Ankle sagittal cut misses its actual plane");
      return { phase, point };
    })
    .sort(
      (
        left: { point: AutoMovieVector3Tuple },
        right: { point: AutoMovieVector3Tuple },
      ): number => AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(left.point, right.point), along),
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
