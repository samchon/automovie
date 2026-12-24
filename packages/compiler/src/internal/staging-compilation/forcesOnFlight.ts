import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";

import type { IFlightAsked } from "./IFlightAsked";
import type { IPasses } from "./IPasses";
import type { IRootCurves } from "./IRootCurves";
import type { ITimed } from "./ITimed";
import { findingsOf } from "./findingsOf";
import { influencedBody } from "./influencedBody";
import { linkFrame } from "./linkFrame";
import { readLaws } from "./readLaws";
import { stagingFinding } from "./stagingFinding";
import { trackFrames } from "./trackFrames";

type IReader = AutoMoviePhysicsInfluencePreparing.IReader;

/**
 * Prepare the influences on a body whose flight has no time yet, or answer `null` when there are
 * none.
 *
 * They act on the body with the attitude of its root and its origin at the centre of what flies, so the
 * time of the flight is that of this centre and no turning has to be known. They are read up to the
 * end of the body, because the flight may last longer than it does now.
 *
 * @param root The state from which it leaves.
 * @param centre The centre of mass of all that flies, metres in the world.
 * @param carried Bodies that it carries.
 * @param tell Takes the findings.
 */
export function forcesOnFlight(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly flight: IFlightAsked;
  readonly root: IAutoMovieResolvedPose.IBody["root"];
  readonly centre: IAutoMovieVector3;
  readonly carried: readonly number[];
  readonly tell: IPasses["tell"];
}): IReader | null {
  const { timed, pieces, flight: { body, interval: { start } }, root, centre, carried, tell } = props;
  const { staging, schedule: { seconds } } = timed;
  const { id, rig, to } = staging.bodies[body]!;
  const interval: IAutoMovieMotionInterval = { start, end: seconds[to]! };
  const read = (bodies: readonly number[], report: IPasses["tell"]): ReturnType<typeof readLaws> =>
    readLaws({ timed, pieces, bodies, owns: () => true, interval, tell: report });
  // @todo A body that carries others with the forces on them, as one body of all their links.
  if (carried.length > 0 && read(carried, () => undefined).length > 0)
    tell(
      stagingFinding({
        kind: "uncalculated",
        segments: ["bodies", body],
        value: carried.map((one) => staging.bodies[one]!.id).join(", "),
        expected: "The time of a flight under all forces on what flies",
        reason: `What ${id} carries is reached by influences, and the engine does not count them yet when it looks for the time of the flight.`,
        fix: "State the second at which the flight ends.",
      }),
    );
  const laws: ReturnType<typeof readLaws> = read([body], tell);
  if (laws.length === 0) return null;

  const base: IAutoMovieResolvedFrameFixed = {
    ...linkFrame(body, 0),
    transform: {
      position: AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(root.rotation), AutoMovieGeometryVector3.subtract(centre, root.position)),
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  const links: IAutoMovieStagingResult<readonly IRootCurves[]> = trackFrames({
    timed, pieces, interval, tell, frames: rig.links.map((_, link) => linkFrame(body, link)), within: base, name: `A link of ${id}`,
  });
  if (!links.success) {
    links.errors.forEach((finding) => tell(finding));
    return null;
  }
  const prepared: IAutoMovieStagingResult<IReader, IReader> = AutoMoviePhysicsInfluencePreparing.prepare({
    body: influencedBody(body, rig, links.value), laws, gravity: staging.staging.gravity, interval, tolerance: staging.staging.tolerance.distance,
  });
  for (const finding of findingsOf(prepared)) tell({ ...finding, segments: ["bodies", body] });
  return prepared.value;
}
