import { AutoMovieGeometryRotationOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsFrameReading } from "@automovie/kinematics";

import type { IMoving } from "./IMoving";
import type { ITimed } from "./ITimed";
import { frameMotion } from "./frameMotion";

/**
 * Divide a push on a frame among the links that place it, at one second.
 *
 * The pushes on the links do the work of the push on the frame for every movement of these links. So
 * a mean of two places gives each its weight of the force, and a common mass gives each link its
 * share of the mass. A frame that no link places, such as one that stays where it was, gives nothing.
 *
 * @param axes Another frame that `wrenchOf` reads.
 * @param wrenchOf Gives force and moment about the frame in world axes, from where both frames are.
 * @returns The links in the same order at every second, those that get nothing too.
 */
export function divideWrench(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly frame: IAutoMovieResolvedFrame;
  readonly axes: IAutoMovieResolvedFrame;
  readonly second: number;
  readonly side: AutoMovieCompilerSide;
  readonly wrenchOf: (
    at: IAutoMovieRigidTransform,
    axes: IAutoMovieRigidTransform,
  ) => ArrayLike<number>;
}): IAutoMovieStagingResult<readonly IShare[]> {
  const { timed, pieces, frame, axes, second, side } = props;
  const { placeFrames } = timed.passes;
  // The last placing is that of the frames themselves, behind those of the seconds at which some were kept.
  const placings: AutoMovieKinematicsFrameReading.IProps[] = [];
  const moved: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
    {
      ...timed,
      passes: {
        ...timed.passes,
        placeFrames: (asked) => {
          placings.push(asked);
          return placeFrames(asked);
        },
      },
    },
    pieces,
    [frame, axes],
    second,
    side,
  );
  if (!moved.success) return moved;
  const [{ at }, { at: inside }] = moved.value as readonly [IMoving, IMoving];
  const wrench: ArrayLike<number> = props.wrenchOf(at, inside);
  const placing: AutoMovieKinematicsFrameReading.IProps = placings.at(-1)!;
  const still: ILinks = placing.links.map(
    (one) => one && { ...one, velocities: new Float64Array((6 * one.frames.length) / 7) },
  );

  /** Metres and radians per second of the frame while the links move as given. */
  const speedsOf = (
    links: ILinks,
  ): IAutoMovieStagingResult<readonly number[]> => {
    const placed: ReturnType<typeof placeFrames> = placeFrames({
      ...placing,
      frames: [frame],
      links,
    });
    if (!placed.success) return placed;
    const { linear, angular } = placed.value[0]!.velocity!;
    return {
      success: true,
      value: [
        linear.x,
        linear.y,
        linear.z,
        ...[angular.x, angular.y, angular.z].map((turn) => turn / AutoMovieGeometryRotationOperations.RAD2DEG),
      ],
    };
  };
  // A frame may move although no link does.
  const alone: IAutoMovieStagingResult<readonly number[]> = speedsOf(still);
  if (!alone.success) return alone;

  const shares: Map<string, IShare> = new Map();
  for (const [body, link] of placersOf(frame, still)) {
    const key: string = `${body}/${link}`;
    if (shares.has(key)) continue;
    const { frames } = still[body]!;
    const values: Float64Array = new Float64Array(6);
    for (let axis: number = 0; axis < 6; ++axis) {
      const velocities: Float64Array = new Float64Array(
        (6 * frames.length) / 7,
      );
      velocities[6 * link +
        axis] =
        axis < 3 ? 1 : AutoMovieGeometryRotationOperations.RAD2DEG;
      const speeds: IAutoMovieStagingResult<readonly number[]> = speedsOf(
        still.map((one, index) => (index === body
          ? { ...one!, velocities }
          : one)),
      );
      if (!speeds.success) return speeds;
      values[axis] =
        speeds.value.reduce((sum, speed, row) => sum + wrench[row]! * (speed - alone.value[row]!), 0);
    }
    const { x, y, z } = at.position;
    const arm: number = Math.sqrt(
      (x - frames[7 * link]!) ** 2 + (y - frames[7 * link + 1]!) ** 2 + (z - frames[7 * link + 2]!) ** 2,
    );
    shares.set(key, { body, link, arm, values });
  }
  return { success: true, value: [...shares.values()] };
}

type ILinks = AutoMovieKinematicsFrameReading.IProps["links"];

/** What one link gets of a push on a frame. */
interface IShare {
  readonly body: number;
  readonly link: number;

  /** Metres from the origin of the link to the frame. */
  readonly arm: number;

  /** Force and moment about the origin of the link, in world axes. */
  readonly values: Float64Array;
}

/** Links whose movement can move a frame. A common mass and a surface may be of any link that was placed. */
function placersOf(
  frame: IAutoMovieResolvedFrame,
  links: ILinks,
): readonly (readonly [body: number, link: number])[] {
  if (frame.type === "loose") return [];
  if (frame.type === "fixed")
    return frame.body === -1 ? [] : [[frame.body, frame.link]];
  if (frame.rule.type !== "mass" && frame.rule.type !== "projected")
    return frame.of.flatMap((
    one,
  ) => placersOf(one, links));
  return links.flatMap((one, body) => (one === null
    ? []
    : Array.from(
        { length: one.frames.length / 7 },
        (_, link) => [body, link] as const,
      )));
}
