import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { activeAt } from "../frame-moving/activeAt";
import { frameMotion } from "../frame-moving/frameMotion";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IPosedTarget } from "./IPosedTarget";

/**
 * List what lasts at a target and would slide where its ways come to rest.
 *
 * A way that stops lets everything stand that the target gives a value. Where a hold also goes on with something
 * that moves, such as the ground below a leg whose trunk walks on or a cart that is held by a hand, its frames then
 * leave each other. So the speeds of both are compared in the directions that are held, and it does not count which
 * side moves.
 *
 * @param pieces The movement in which the ways come to rest at the target.
 * @returns Numbers of the statements.
 */
export function listSliding(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { second, laid }: Pick<IPosedTarget, "second" | "laid">,
): IAutoMovieStagingResult<readonly number[]> {
  const { reads, staging, schedule: { seconds } } = timed;
  const holds = Array.from(activeAt(staging, seconds, second)).flatMap((
    number,
  ): readonly IHeldPair[] => {
    const { statement, frames: [a, b] } = staging.statements[number]!;
    const directions: AutoMovieResolvedNumbers<IAutoMovieDirections> | null = statement.type === "relation"
      ? (statement.hold ?? {})
      : statement.type === "goal" && statement.aim.type === "frame" ? (statement.aim.hold ?? {}) : null;
    const { start, end } = statementInterval(staging, seconds, number);
    return directions !== null && start < end && reads.statements[number]!.may.some((
      { body, root, coordinates },
    ) =>
      laid.some((one) => one.body === body && ((one.root && root) || one.coordinates.some((
        coordinate,
      ) => coordinates.includes(coordinate)))))
      ? [{ number, directions, frames: [a!, b!] }]
      : [];
  });
  if (holds.length === 0) return { success: true, value: [] };
  const motion: ReturnType<typeof frameMotion> = frameMotion(
    timed,
    pieces,
    holds.flatMap(({ frames }) => frames),
    second,
    second === seconds[0] ? "right" : "left",
  );
  if (!motion.success) return motion;
  return {
    success: true,
    value: holds.flatMap(({ number, directions }, index) => {
      const [a, b] = [motion.value[2 * index]!, motion.value[2 * index + 1]!];
      const { add, cross, scale, subtract } = AutoMovieGeometryVector3;
      const carried = add(a.velocity.linear, scale(cross(a.velocity.angular, subtract(b.at.position, a.at.position)), Math.PI / 180));
      const [shift, turn] = [subtract(b.velocity.linear, carried), subtract(b.velocity.angular, a.velocity.angular)].map((
        one,
      ) =>
        AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(a.at.rotation), one));
      const speeds: readonly number[] = [shift!.x, shift!.y, shift!.z, turn!.x, turn!.y, turn!.z];
      return AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.some((
        name,
        axis,
      ) => {
        const hold = directions[name];
        return Math.abs(speeds[axis]!) > STILL &&
          (hold === undefined || hold.type === "kept" || (hold.type === "held" && typeof hold.value === "number"));
      }) ? [number] : [];
    }),
  };
}

/** Metres or degrees per second below which nothing moves but by rounding. */
const STILL: number = 1e-6;

/** Two frames of a statement that lasts. */
interface IHeldPair {
  readonly number: number;
  readonly directions: AutoMovieResolvedNumbers<IAutoMovieDirections>;
  readonly frames: readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame];
}
