import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { readPose } from "../frame-moving/readPose";
import type { ITimed } from "../leg-solving/ITimed";
import { findPieces } from "../pose-joining/findPieces";
import type { ISolvedKnot } from "./ISolvedKnot";
import { carryDifference } from "./carryDifference";

/** Read a held correction at its source and carry it to a full starting pose. */
export function carryHeldPose(
  { passes, staging, schedule }: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
  from: ISolvedKnot,
  second: number,
  framePieces = findPieces.reader(pieces),
  participants?: Int32Array,
): IAutoMovieStagingResult<IAutoMovieResolvedPose> {
  const poseAt = (at: number, bodies: Iterable<number>) => readPose({
    passes, staging, pieces, framePieces, bodies, second: at,
    side: at === schedule.seconds[1] ? "left" : "right",
  });
  // Include the passive members of every component that the solve can read.
  // The earlier offset only needs the open bodies and their holder chains.
  const there = poseAt(from.second, unknowns.map(({ body }) => body));
  if (!there.success) return there;
  const here = poseAt(second, participants ?? staging.bodies.keys());
  if (!here.success) return here;
  return {
    success: true,
    value: carryDifference(staging, unknowns, there.value, from.pose, here.value),
  };
}
