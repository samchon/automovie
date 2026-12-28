import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { readPose } from "../frame-moving/readPose";
import type { ITimed } from "../leg-solving/ITimed";
import type { ISolvedKnot } from "./ISolvedKnot";
import { carryDifference } from "./carryDifference";

/** Read a held correction at its source and carry it to a full starting pose. */
export function carryHeldPose(
  { passes, staging, schedule }: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
  from: ISolvedKnot,
  second: number,
): IAutoMovieStagingResult<IAutoMovieResolvedPose> {
  const poseAt = (at: number, bodies: Iterable<number>) => readPose({
    passes, staging, pieces, bodies, second: at,
    side: at === schedule.seconds[1] ? "left" : "right",
  });
  // The solve needs a complete starting pose, including passive bodies.
  // The earlier offset only needs the open bodies and their holder chains.
  const there = poseAt(from.second, unknowns.map(({ body }) => body));
  if (!there.success) return there;
  const here = poseAt(second, staging.bodies.keys());
  if (!here.success) return here;
  return {
    success: true,
    value: carryDifference(staging, unknowns, there.value, from.pose, here.value),
  };
}
