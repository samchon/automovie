import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMovementSource } from "./IMovementSource";
import type { IRelationSide } from "./IRelationSide";
import { changesDuring } from "./changesDuring";
import { findBodyPieces } from "./findBodyPieces";
import { fitContactWay } from "./fitContactWay";
import { takeRelationSide } from "./takeRelationSide";

/**
 * Tell how a contact goes with the frame that bears it, from the second at which it was
 * read, or `null` where that frame rests over the interval.
 *
 * A link that shifts without a turn carries every point of itself by the same curve, so
 * the answer is exact. One that turns, or moves by its joints, is followed by cubics that
 * keep every corner within the tolerance.
 *
 * @param corners The corners of the contact at that second, in the world.
 */
export function moveContactBearer(
  producer: string,
  source: IMovementSource,
  interval: IAutoMovieMotionInterval,
  second: number,
  side: IRelationSide,
  corners: readonly IAutoMovieVector3[],
  tolerance: Pick<IAutoMovieTolerance, "distance" | "angle">,
): IAutoMovieStagingResult<IAutoMovieResolvedPieces | null> {
  const { staging, pieces } = source;
  const { body, link, bodies, slides } = side;
  if (!bodies.length) return { success: true, value: null };
  if (slides) {
    for (const one of bodies) {
      const rests: IAutoMovieStagingResult<boolean> = restsDuring(
        source,
        interval,
        one,
      );
      if (!rests.success) return rests;
      if (!rests.value)
        return fitContactWay(producer, source, interval, second, side, corners, tolerance);
    }
    return { success: true, value: null };
  }

  const own: IAutoMovieResolvedPieces | undefined = findBodyPieces(
    pieces,
    body,
    interval,
  );
  if (!own?.place || !own.attitude) return { success: true, value: null };
  const { rig } = staging.bodies[body]!;
  // A link that came off no longer goes with the root.
  let turns: boolean =
    changesDuring(own.attitude, interval) || Boolean(own.parted?.length);
  for (let above: number = link; above >= 0; above = rig.links[above]!.parent) {
    const { first, count } = rig.links[above]!;
    for (
      const curve of
      own.coordinates.slice(Math.max(first, 0), Math.max(first, 0) + count)
    )
      turns ||= curve !== null && changesDuring(curve, interval);
  }
  const shifts: boolean = changesDuring(own.place, interval);
  const holder: IAutoMovieStagingResult<IRelationSide | null> = findHolder(
    source,
    own,
  );
  if (!holder.success) return holder;
  if (!turns && !shifts)
    return holder.value ? moveContactBearer(producer, source, interval, second, holder.value, corners, tolerance) : { success: true, value: null };
  if (turns || holder.value)
    return fitContactWay(producer, source, interval, second, side, corners, tolerance);

  const { times, coefficients, repeats } = own.place;
  const there: Float64Array = new Float64Array(3);
  Cubic.readStagedCurve(
    own.place,
    second,
    second < interval.end ? "right" : "left",
    there,
  );
  const place: IAutoMovieStagedCurve = {
    kind: "place",
    width: 3,
    times,
    ...(repeats ? { repeats } : {}),
    coefficients: coefficients.map((value, index) => (index % 4
      ? value
      : value - there[(index / 4) % 3]!)),
  };
  return {
    success: true,
    value: {
      body,
      interval,
      holder: -1,
      place,
      attitude: null,
      coordinates: [],
      still: new Float64Array(),
    },
  };
}

/** The frame of another body that holds the root of a body, or `null` for the world, which also takes one that a rule finds. */
function findHolder(
  { staging }: IMovementSource,
  { body, holder }: IAutoMovieResolvedPieces,
): IAutoMovieStagingResult<IRelationSide | null> {
  if (holder >= 0)
    for (const frame of staging.statements[holder]!.frames.slice(0, 2)) {
      const held: IAutoMovieStagingResult<IRelationSide> = takeRelationSide(
        staging,
        frame,
      );
      if (
        !held.success ||
        (!held.value.slides &&
        held.value.body !== body &&
        held.value.body >= 0)
      )
        return held;
    }
  return { success: true, value: null };
}

/** Whether nothing of a body and of what holds it changes. */
function restsDuring(
  source: IMovementSource,
  interval: IAutoMovieMotionInterval,
  body: number,
): IAutoMovieStagingResult<boolean> {
  const own: IAutoMovieResolvedPieces | undefined = findBodyPieces(
    source.pieces,
    body,
    interval,
  );
  if (!own) return { success: true, value: true };
  if (
    own.parted?.length ||
    [own.place, own.attitude, ...own.coordinates].some((curve) => curve !== null && changesDuring(curve, interval))
  )
    return { success: true, value: false };
  const holder: IAutoMovieStagingResult<IRelationSide | null> = findHolder(
    source,
    own,
  );
  if (!holder.success) return holder;
  return holder.value
    ? restsDuring(source, interval, holder.value.body)
    : { success: true, value: true };
}
