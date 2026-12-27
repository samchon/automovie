import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { readFrameCurves } from "../curve-writing/readFrameCurves";
import { bendsOf } from "../frame-owners/bendsOf";
import type { ITimed } from "../leg-solving/ITimed";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import type { IMassState } from "./IMassState";
import { forceOfBurden } from "./forceOfBurden";
import { massOver } from "./massOver";

/**
 * Tell whether some contacts could give a thing on a known way the force that its way needs.
 *
 * The answer is no only with a proof: at one second every push that friction lets the contacts
 * give points away from that force. A contact that can also pull, or of which the friction is
 * not known, proves nothing.
 *
 * @param bodies Numbers of the thing and of what lies on it.
 * @param contacts Those between it and its bearers, seen from the bearers.
 */
export function canBear(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  bodies: readonly number[],
  contacts: readonly AutoMovieKinematicsMassMovement.IContact[],
  interval: IAutoMovieMotionInterval,
): IAutoMovieStagingResult<boolean> {
  const { staging } = timed;
  const { gravity, tolerance } = staging.staging;
  if (
    contacts.some(({ at }) => at.normal === null || at.friction === null || (at.pull ?? 0) > 0)
  )
    return { success: true, value: true };
  const read: (
    second: number,
    side: "left" | "right",
  ) => IAutoMovieStagingResult<IMassState> = massOver(timed, pieces, bodies);
  const burden: IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IApplied> = forceOfBurden(
    {
      relation: contacts[0]!.at.relation,
      seconds: secondsWithin(
        interval,
        bendsOf(staging, pieces, bodies, null, interval),
      ),
      read,
      gravity,
      fall: AutoMovieGeometryVector3.length(gravity),
      tolerance: tolerance.distance,
      tell: timed.passes.tell,
    },
  );
  if (!burden.success) return burden;
  const { start, end } = interval;
  const value: boolean = ([[start, "right"], [(start + end) / 2, "right"], [end, "left"]] as const).every((
    [second, side],
  ) => {
    const load: IAutoMovieVector3 = readFrameCurves(burden.value.force, null, second, side).at.position;
    const size: number = AutoMovieGeometryVector3.length(load);
    if (size === 0) return true;
    return contacts.some(({ at: { normal, friction }, moves }) => {
      const now: IAutoMovieVector3 =
        moves === null || moves.attitude === null
          ? normal!
          : AutoMovieGeometryQuaternion.rotateVector(readFrameCurves(moves.place!, moves.attitude, second, side).at.rotation, normal!);
      const away: number = -AutoMovieGeometryVector3.dot(now, load) / size;
      return away < friction! * Math.sqrt(Math.max(0, 1 - away * away));
    });
  });
  return { success: true, value };
}
