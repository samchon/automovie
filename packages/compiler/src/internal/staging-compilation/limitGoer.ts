import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedRig,
  IAutoMovieStagingOpponentLimit,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsReach } from "@automovie/kinematics";

import type { ITimed } from "./ITimed";
import { coordinateLimits } from "./coordinateLimits";

/** How fast a frame can go at most, each `null` when nothing bounds it. */
interface IGoerLimits {
  /** Metres per second. */
  readonly speed: number | null;

  /** Metres per second squared. */
  readonly acceleration: number | null;

  /** The limit of the joint that has the greatest part in the speed. */
  readonly limit: IAutoMovieStagingOpponentLimit | null;
}

/** Nothing bounds a frame that a root or something without a limit moves. */
const UNBOUNDED: IGoerLimits = { speed: null, acceleration: null, limit: null };

/**
 * Bound how fast a body can move one of its frames, before any pose on the way is known.
 *
 * Each joint moves the frame at most as fast as it turns at its greatest distance from it, and
 * the sum over the joints is the bound. So no pose is faster and most are slower. The time that
 * the found poses really need is asked for later.
 *
 * Of several joints the turning of one pulls the frame of the others about, so the sum of their
 * accelerations bounds nothing. One joint alone has a bound.
 *
 * @param may What the statement lets move.
 */
export function limitGoer(
  { passes, staging }: Pick<ITimed, "passes" | "staging">,
  body: number,
  frame: IAutoMovieResolvedFrame,
  may: readonly IAutoMovieResolvedPart.IUnknown[],
): IAutoMovieStagingResult<IGoerLimits> {
  const own: IAutoMovieResolvedPart.IUnknown | undefined = may.find((one) => one.body === body);
  if (own === undefined || own.root || frame.type !== "fixed" || frame.body !== body) return { success: true, value: UNBOUNDED };
  const { id, rig } = staging.bodies[body]!;
  const chain: Set<number> = new Set();
  for (let link: number = frame.link; link > 0; link = rig.links[link]!.parent) chain.add(link);
  const joints: readonly number[] = Array.from(own.coordinates).filter((coordinate) => chain.has(rig.coordinates[coordinate]!.link));
  if (joints.length === 0) return { success: true, value: UNBOUNDED };

  let speed: number = 0;
  let acceleration: number | null = null;
  let greatest: { readonly part: number; readonly limit: IAutoMovieStagingOpponentLimit } | null = null;
  for (const coordinate of joints) {
    const limits: ReturnType<typeof coordinateLimits> = coordinateLimits(id, rig, coordinate);
    if (limits.speed === null) return { success: true, value: UNBOUNDED };
    const lever: IAutoMovieStagingResult<number> = leverOf(rig, coordinate, frame);
    if (!lever.success) return lever;
    const part: number = limits.speed.limit.value * lever.value;
    speed += part;
    if (greatest === null || part > greatest.part) greatest = { part, limit: limits.speed };
    if (joints.length === 1 && limits.acceleration !== null) acceleration = limits.acceleration.limit.value * lever.value;
  }
  return { success: true, value: { speed, acceleration, limit: greatest?.limit ?? null } };

  /** Metres by which a coordinate moves the frame at most for each of its units. */
  function leverOf(
    { coordinates }: IAutoMovieResolvedRig,
    coordinate: number,
    { link, transform }: Extract<IAutoMovieResolvedFrame, { readonly type: "fixed" }>,
  ): IAutoMovieStagingResult<number> {
    const { link: moved, unit } = coordinates[coordinate]!;
    if (unit !== "deg") return { success: true, value: 1 };
    const reach: IAutoMovieStagingResult<AutoMovieKinematicsReach.IReach> = passes.boundReach({
      rig,
      from: { link: moved, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      to: { link, transform },
      free: null,
      values: Float64Array.from(coordinates, ({ rest }) => rest),
    });
    return reach.success ? { success: true, value: AutoMovieGeometryMath.radians(1) * reach.value.most } : reach;
  }
}
