import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMovingContact } from "../mass-movement/IMovingContact";
import { findPieces } from "../pose-joining/findPieces";
import type { IMassGroup } from "./IMassGroup";
import { massCentre } from "./massCentre";
import { readMassPose } from "./readMassPose";
import { sweepMassValues } from "./sweepMassValues";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Tell the borders within which the contacts of a group bear it at rest, or `null` for none.
 *
 * A pose whose mass was not moved yet has no acceleration to be judged by. A mass that rests
 * asks the least of its contacts, and its borders do not depend on its height. What it carries
 * on a known way weighs with it.
 *
 * Contacts whose borders cannot be told give none. The movement of the mass reads the same
 * contacts and tells what is wrong with them.
 *
 * @param pieces The movement from which the contacts are read.
 */
export function supportAtRest(
  timed: Pick<ITimed, "passes" | "staging" | "schedule">,
  pieces: readonly IAutoMovieResolvedPieces[],
  { phase, interval, bodies: own, contacts, burdens }: IMassGroup.IPhase,
  second: number,
  framePieces = findPieces.reader(pieces),
): IAutoMovieStagingResult<IRest | null> {
  const { passes, staging, schedule } = timed;
  const { gravity, tolerance } = staging.staging;
  if (contacts.length === 0 || AutoMovieGeometryVector3.length(gravity) === 0)
    return { success: true, value: null };
  const bodies: readonly number[] = [...new Set([...own, ...burdens.flatMap((
    burden,
  ) => burden.bodies)])].sort(
    (a, b) => a - b,
  );
  const side = second === interval.end && interval.start < second ? "left" : "right";
  const pose = readMassPose(timed, pieces, framePieces, bodies, second, side);
  if (!pose.success) return pose;
  const centres = sweepMassValues(passes, staging, pose.value.bodies, "centre", (one) => one.centre!);
  if (!centres.success) return centres;
  const { mass, centre } = massCentre(centres.value);
  if (mass <= 0) return { success: true, value: null };
  const bearing: ReturnType<typeof passes.readContacts> = passes.readContacts({
    staging,
    schedule,
    pieces,
    bodies: Int32Array.from(own),
    phase,
    second,
    side,
    slips: false,
  });
  // Between the group and what it carries nothing bears it.
  const missing = new Set(contacts.map(({ at }) => at.relation));
  const borders = bearing.value.filter(({ patches, at }: IMovingContact) =>
    !patches?.separatedAtAnchor && missing.delete(at.relation),
  ).map(({ at }) => at);
  if (missing.size) return { success: true, value: null };
  const support: IAutoMovieStagingResult<AutoMovieKinematicsMassSupport.ISupport> = passes.measureSupport(
    {
      mass,
      gravity,
      centre,
      acceleration: NONE,
      turning: NONE,
      force: NONE,
      moment: NONE,
      contacts: borders,
      tolerance: tolerance.distance,
      loads: false,
    },
  );
  if (!support.success || support.value.edges.length === 0)
    return { success: true, value: null };
  return {
    success: true,
    value: {
      reserve: support.value.reserve,
      place: {
        bodies: Int32Array.from(bodies),
        centre: [null, null, null],
        velocity: null,
        edges: support.value.edges,
        rank: AutoMovieKinematicsStagingReading.defaultRank({ of: "balance" }),
      },
    },
  };
}

/** The borders at rest and the signed distance of the current load from them. */
interface IRest {
  readonly place: AutoMovieKinematicsPoseSolve.IMassPlace;
  readonly reserve: number;
}
