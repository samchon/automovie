import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieStagedEvent,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";

/**
 * Where a contact happens and how fast its two sides close there.
 *
 * An impact states its speed. For any other touch it is the difference of the
 * velocities that the matter of each side has at the point, whether a link or a loose
 * part, so what is set down gently has a speed of zero and what lands has more.
 *
 * @param sample The bodies at the second of the event, read from the left with
 *   their rates, because the speed before the touch is asked.
 * @param search How the nearest solid is found, where a caller asks for many touches.
 * @returns Null when the event has no place, or a side that is no matter and that states
 *   no speed.
 */
export function contactPlace(
  motion: Pick<IAutoMovieStagedMotion, "bodies" | "relations">,
  sample: Pick<IAutoMovieStagedSample, "bodies">,
  event: IAutoMovieStagedEvent,
  search?: AutoMovieKinematicsStagedSampling.SolidSearch,
): { readonly point: IAutoMovieVector3; readonly speed: number } | null {
  const sides: readonly IAutoMovieResolvedFrame[] =
    event.relation === -1
      ? []
      : [
          motion.relations[event.relation]!.a,
          motion.relations[event.relation]!.b,
        ];
  let point: IAutoMovieVector3 | null = event.point;
  for (const side of sides)
    point ??= AutoMovieKinematicsStagedSampling.sidePlace(motion, sample, side);
  if (!point) return null;
  if (event.speed !== null) return { point, speed: event.speed };
  const velocities: IAutoMovieVector3[] = [];
  for (const side of sides) {
    const velocity: IAutoMovieVector3 | null =
      AutoMovieKinematicsStagedSampling.sideVelocity(
        motion,
        sample,
        side,
        point,
        search,
      );
    if (!velocity) return null;
    velocities.push(velocity);
  }
  return velocities.length === 2
    ? {
        point,
        speed: AutoMovieGeometryVector3.distance(velocities[0]!, velocities[1]!),
      }
    : null;
}
