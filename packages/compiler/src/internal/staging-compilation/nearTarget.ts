import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IStated } from "./IStated";
import type { ITarget } from "./ITarget";
import type { ITimed } from "./ITimed";
import { activeAt } from "./activeAt";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { keyedAt } from "./keyedAt";
import { meetByRoot } from "./meetByRoot";
import { middleOf } from "./middleOf";
import { readPose } from "./readPose";

/**
 * Make the pose from which the pose of a target departs as little as it can.
 *
 * What no base ever stated rests, and everything else is where the movement has it. So a coordinate
 * keeps the value at which it came to rest behind its base. A wish for a single coordinate and a key
 * put it at their value, or in the middle of the borders. A wish for a frame on a root puts that
 * root where the frame is met, in the directions that are asked. These are starts and no holds: a
 * wish keeps its rank and gives way as before.
 *
 * @param pieces The movement with everything that is finished.
 * @param stated What the bases state that hold at the second.
 * @param known What a base states there or stated before.
 */
export function nearTarget(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { second, open, roots }: ITarget,
  stated: IStated,
  known: IStated,
): IAutoMovieStagingResult<IAutoMovieResolvedPose> {
  const { passes, staging, schedule } = timed;
  const side: AutoMovieCompilerSide = second === schedule.seconds[0] ? "right" : "left";
  const there: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
    passes, staging, pieces, bodies: staging.bodies.keys(), second, side,
  });
  if (!there.success) return there;

  // The strongest wish comes first, and among equal ones the first that is stated.
  const wishes: readonly IAutoMovieResolvedStatement[] = [...activeAt(staging, schedule.seconds, second)]
    .map((number) => staging.statements[number]!)
    .filter(({ statement }) => statement.type === "goal" || statement.type === "keys")
    .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
  let pose: IAutoMovieResolvedPose = {
    bodies: there.value.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const values: Float64Array = one.values.slice();
      const { rig } = staging.bodies[one.body]!;
      for (const { body, coordinates } of open)
        if (body === one.body)
          for (const coordinate of coordinates)
            if (!stated(body, coordinate))
              values[coordinate] =
                wishedValue(wishes, schedule.seconds, second, body, coordinate) ??
                (known(body, coordinate) ? one.values[coordinate]! : rig.coordinates[coordinate]!.rest);
      return { ...one, values, velocity: null, rates: null };
    }),
  };

  for (const body of roots) {
    const wish: IAutoMovieResolvedStatement | undefined = wishes.find(({ statement, frames }) => {
      const own = frames[1];
      return (
        statement.type === "goal" &&
        statement.aim.type === "frame" &&
        own?.type === "fixed" &&
        own.body === body &&
        own.link === 0 &&
        !bodiesOfFrame(frames[0]!).includes(body)
      );
    });
    if (wish === undefined) continue;
    const met: IAutoMovieStagingResult<IAutoMovieResolvedPose> = meetByRoot(timed, pieces, pose, second, wish, body);
    if (!met.success) return met;
    pose = met.value;
  }
  return { success: true, value: pose };
}

/** The value that the strongest wish for one coordinate alone states, or `null`. */
function wishedValue(
  wishes: readonly IAutoMovieResolvedStatement[],
  seconds: Float64Array,
  second: number,
  body: number,
  coordinate: number,
): number | null {
  for (const wish of wishes) {
    const { statement, coordinates, bodies } = wish;
    if (statement.type === "keys" && bodies[0] === body) {
      const value: number | null = keyedAt(wish, seconds, second).get(coordinate)?.value ?? null;
      if (value !== null) return value;
    }
    if (statement.type !== "goal" || statement.aim.type !== "measure") continue;
    const { measure, within } = statement.aim;
    const use = coordinates[0];
    if (measure.type !== "coordinate" || use === undefined) continue;
    // A share of several joints is one number for all of them and gives none its own.
    if (use.body !== body || use.coordinates.length !== 1 || use.coordinates[0] !== coordinate) continue;
    const middle: number | null = middleOf(within);
    if (middle !== null) return middle;
  }
  return null;
}
