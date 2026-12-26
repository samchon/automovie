import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { readPose } from "../frame-moving/readPose";
import { readsMass } from "../least-work/readsMass";
import type { ITimed } from "../leg-solving/ITimed";
import { bodiesOfStatement } from "../staging-opening/bodiesOfStatement";
import { prepareLack } from "./prepareLack";

/**
 * Prepare to tell how far a contact is from being met, if it came at any second.
 *
 * One pose of the bodies that the statement names tells what lacks in metres and in degrees, so each
 * second is read once for both.
 *
 * @param pieces The movement of the bodies before anybody goes there.
 * @param statement Number of the goal or the relation.
 */
export function measureGap(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  statement: number,
): GapAt {
  const { passes, staging } = timed;
  const lackOn: ReturnType<typeof prepareLack> = prepareLack(timed, pieces, statement);
  const asked: ITimed["staging"]["statements"][number] = staging.statements[statement]!;
  // A common mass hangs on whatever its bodies bear.
  const bodies: readonly number[] = asked.frames.some(readsMass)
    ? [...staging.bodies.keys()]
    : bodiesOfStatement(staging.statements, asked);
  const known: Map<number, ReturnType<typeof lackOn>> = new Map();
  return (second, unit) => {
    let lack: ReturnType<typeof lackOn> | undefined = known.get(second);
    if (lack === undefined) known.set(second, (lack = read(second)));
    return lack.success ? { success: true, value: lack.value[unit] } : lack;
  };

  /** At the begin of the staging nothing lies on the left. */
  function read(second: number): ReturnType<typeof lackOn> {
    const side = second === 0 ? "right" : "left";
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies,
      second,
      side,
    });
    return pose.success ? lackOn(pose.value, second, side) : pose;
  }
}

type Lack = Extract<ReturnType<ReturnType<typeof prepareLack>>, { readonly success: true }>["value"];

/** Tells what a contact lacks at a second in one unit, or `null` when it asks for nothing in that unit. */
type GapAt = (
  second: number,
  unit: keyof Lack,
) => IAutoMovieStagingResult<Lack[keyof Lack]>;
