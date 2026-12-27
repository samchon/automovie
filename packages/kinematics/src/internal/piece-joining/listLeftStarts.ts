import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { readPose } from "../frame-moving/readPose";
import { startsAt } from "../frame-moving/startsAt";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * List the bodies that a movement places elsewhere at their first second than they are stated to start.
 *
 * The curves do not have such a start, and a frame that stays from that second is read in it.
 */
export function listLeftStarts(
  { passes, staging, schedule: { seconds } }: Pick<ITimed, "passes" | "staging" | "schedule">,
  pieces: readonly IAutoMovieResolvedPieces[],
): IAutoMovieStagingResult<readonly AutoMovieKinematicsMotionWriting.IStart[]> {
  const left: AutoMovieKinematicsMotionWriting.IStart[] = [];
  const begins: ReadonlySet<number> = new Set(
    staging.bodies.flatMap(({ start, from }) => (start === null
      ? []
      : [seconds[from]!])),
  );
  for (const second of begins) {
    const starts: IAutoMovieStagingResult<readonly IAutoMovieResolvedPose.IBody[]> = startsAt(
      { passes, staging },
      seconds,
      second,
    );
    if (!starts.success) return starts;
    const there: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies: starts.value.map(({ body }) => body),
      second,
      side: "right",
    });
    if (!there.success) return there;
    for (const { body, root, values } of starts.value) {
      const own: IAutoMovieResolvedPose.IBody | undefined = there.value.bodies.find(
        (one) => one.body === body,
      );
      if (
        own !== undefined &&
        !(isSamePlace(root, own.root) &&
        values.every((
        value,
        coordinate,
      ) => value === own.values[coordinate]))
      )
        left.push({ body, root, values });
    }
  }
  return { success: true, value: left };
}

/** Whether two places are one. Both signs of a quaternion are one attitude, and its length is right to the rounding. */
function isSamePlace(
  a: IAutoMovieRigidTransform,
  b: IAutoMovieRigidTransform,
): boolean {
  const [p, q] = [a.position, b.position];
  return p.x === q.x && p.y === q.y && p.z === q.z &&
    Math.abs(AutoMovieGeometryQuaternion.dot(a.rotation, b.rotation)) >= 1 - ROUNDING;
}

/** Share by which the product of two unit quaternions of one attitude may miss 1: four products with their sums, and two lengths. */
const ROUNDING: number = 8 * Number.EPSILON;
