import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryRigReadingOperations,
} from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { middleOf } from "../curve-writing/middleOf";
import { directionsBetween } from "../frame-moving/directionsBetween";
import { frameFromDirections } from "../frame-moving/frameFromDirections";
import { keptFrames } from "../frame-moving/keptFrames";
import { placeFramesIn } from "../frame-moving/placeFramesIn";
import { readPose } from "../frame-moving/readPose";
import { relationsRead } from "../frame-moving/relationsRead";
import { relativeTo } from "../frame-moving/relativeTo";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { borneBodies } from "../frame-owners/borneBodies";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * Move the root of a body so that a wished frame of it lies where it is wanted.
 *
 * All its joints stay, so the frame moves as one with the root. A direction that is left open
 * keeps the number that it has, and one between two borders takes their middle. A wish for a
 * common mass turns nothing, because that frame keeps the axes of the world.
 *
 * @param pieces The movement, for what stays where it was at another second.
 * @param pose Every body at `second`.
 * @param wish A goal whose second frame moves with the body.
 */
export function meetByRoot(
  { passes, staging, schedule, tracks }: Pick<ITimed, "passes" | "staging" | "schedule" | "tracks">,
  pieces: readonly IAutoMovieResolvedPieces[],
  pose: IAutoMovieResolvedPose,
  second: number,
  { statement, frames }: IAutoMovieResolvedStatement,
  body: number,
): IAutoMovieStagingResult<IAutoMovieResolvedPose> {
  const pair = [frames[0]!, frames[1]!] as const;
  let neededBodies: ReadonlySet<number> | undefined;
  const kept: ReturnType<typeof keptFrames> = keptFrames(
    { passes, staging, schedule, tracks },
    pair,
    second,
    "left",
    (at, side) => {
      if (at === second) return { success: true, value: pose };
      neededBodies ??= borneBodies(staging, pieces, [
        body,
        ...bodiesOfFrame(pair[0]),
        ...bodiesOfFrame(pair[1]),
      ]);
      return readPose({
        passes,
        staging,
        pieces,
        bodies: neededBodies,
        second: at,
        side,
      });
    },
  );
  if (!kept.success) return kept;
  const placed: IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> = placeFramesIn(
    {
      passes,
      staging,
      pose,
      frames: pair,
      relations: relationsRead(staging, schedule.seconds, pair, second),
      kept: kept.value,
    },
  );
  if (!placed.success) return placed;
  const [target, own] = placed.value as readonly [
    AutoMovieKinematicsFrameReading.IPlaced,
    AutoMovieKinematicsFrameReading.IPlaced,
  ];
  const isMass: boolean = pair[1].type === "derived" &&
    pair[1].rule.type === "mass";
  const hold: AutoMovieResolvedNumbers<IAutoMovieDirections> =
    statement.type === "goal" && statement.aim.type === "frame"
      ? (statement.aim.hold ?? {})
      : {};
  const six: Float64Array = directionsBetween(target.at, own.at);
  AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.forEach((name, index): void => {
    if (isMass && index >= 3) return;
    const direction = hold[name];
    const middle: number | null = direction?.type === "bounded" ? middleOf(direction) : null;
    if (direction === undefined) six[index] = 0;
    else if (direction.type === "held" && typeof direction.value === "number")
      six[index] = direction.value;
    else if (middle !== null) six[index] = middle;
  });
  const { prepareCompose } = AutoMovieGeometryRigidTransform;
  const wanted: IAutoMovieRigidTransform = prepareCompose(target.at)(
    frameFromDirections(six),
  );
  return {
    success: true,
    value: {
      bodies: pose.bodies.map((one) =>
        one.body === body
          ? {
              ...one,
              root: prepareCompose(wanted)(relativeTo(own.at, one.root)),
            }
          : one,
      ),
    },
  };
}
