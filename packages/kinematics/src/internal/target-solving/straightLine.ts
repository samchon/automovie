import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { seeFrame } from "../frame-moving/seeFrame";
import type { ITimed } from "../leg-solving/ITimed";
import type { IStraightRun } from "./IStraightRun";
import { MOST_PRODUCT } from "./MOST_PRODUCT";

/**
 * Find the line to which the way of a run is drawn, with its time.
 *
 * It joins both ends of the way, and as much of it is done at each second as of the movement itself.
 * The frame may pass both ends with a speed that points beside the line or differs from that of the
 * movement, and the way keeps it. That difference runs out toward the other end: a polynomial of the
 * fifth degree that has the rate at its own end and else neither value nor rate nor acceleration.
 *
 * @param pieces The movement without this.
 * @param second The second of the target.
 */
export function straightLine(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { statement, straight, time: { peak, share }, movers }: IStraightRun,
  second: number,
): IAutoMovieStagingResult<IStraightLine> {
  const { add, addScaled, dot, length, scale, subtract } = AutoMovieGeometryVector3;
  const { passes, staging } = timed;
  const start: number = movers.reduce(
    (least, one) => Math.min(least, one.start),
    second,
  );
  const seconds: number = second - start;
  const from: ReturnType<typeof seeFrame> = seeFrame(
    timed,
    pieces,
    statement,
    start,
    "right",
  );
  if (!from.success) return from;
  const to: ReturnType<typeof seeFrame> = seeFrame(
    timed,
    pieces,
    statement,
    second,
    "left",
  );
  if (!to.success) return to;
  const [first, last] = [from.value, to.value];
  const chord: IAutoMovieVector3 = subtract(last.place, first.place);
  const square: number = dot(chord, chord);
  const hasWay: boolean = Math.sqrt(square) >
    staging.staging.tolerance.distance;

  // Where the speed decides the share, it is that of the frame along its way.
  const product: number = hasWay
    ? (dot(last.rate, chord) * seconds) / square
    : 0;
  const met: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> = passes.shapeStep(
    {
      peak,
      meets: share === null
        ? {
            type: "product",
            product: Math.min(Math.max(product, 0), MOST_PRODUCT),
          }
        : { type: "share", share },
    },
  );
  if (!met.success) return met;
  const stepAt = (
    at: number,
  ): IAutoMovieStagingResult<{ readonly done: number; readonly rate: number }> => {
    if (at <= start) return { success: true, value: { done: 0, rate: 0 } };
    const part: number = Math.min(1, (at - start) / seconds);
    const step: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> = passes.shapeStep(
      { peak, meets: { type: "share", share: part * met.value.share } },
    );
    if (!step.success) return step;
    const done: number = step.value.done / met.value.done;
    return {
      success: true,
      value: { done, rate: (step.value.product * done) / (part * seconds) },
    };
  };
  const end: ReturnType<typeof stepAt> = stepAt(second);
  if (!end.success) return end;
  const leaves: IAutoMovieVector3 = first.rate;
  const arrives: IAutoMovieVector3 = addScaled(
    last.rate,
    chord,
    -end.value.rate,
  );
  const transverse = (way: IAutoMovieVector3): IAutoMovieVector3 =>
    hasWay ? addScaled(way, chord, -dot(way, chord) / square) : way;
  const across = (place: IAutoMovieVector3): IAutoMovieVector3 => transverse(
    subtract(place, first.place),
  );

  return {
    success: true,
    value: {
      start,
      transverse,
      at: (at) => {
        const seen: ReturnType<typeof seeFrame> = seeFrame(
          timed,
          pieces,
          statement,
          at,
          at <= start ? "right" : "left",
        );
        if (!seen.success) return seen;
        const step: ReturnType<typeof stepAt> = stepAt(at);
        if (!step.success) return step;
        const { place, attitude } = seen.value;
        const [past, left]: readonly [number, number] = [
          (at - start) / seconds,
          (second - at) / seconds,
        ];
        const line: IAutoMovieVector3 = addScaled(
          addScaled(
            addScaled(first.place, chord, step.value.done),
            leaves,
            seconds * past * left * left * left * (1 + 3 * past),
          ),
          arrives,
          -seconds * left * past * past * past * (1 + 3 * left),
        );
        const plain: IAutoMovieVector3 = scale(across(place), 1 - straight);
        return {
          success: true,
          value: {
            place: add(place, scale(subtract(line, place), straight)),
            original: place,
            attitude,
            beside: (other) => length(subtract(across(other), plain)),
          },
        };
      },
    },
  };
}

/** What a run is drawn to. */
interface IStraightLine {
  /** The part of a displacement or a velocity perpendicular to the chord. */
  readonly transverse: (way: IAutoMovieVector3) => IAutoMovieVector3;
  /** The second from which on the frame is led to the target. */
  readonly start: number;

  /** What is wanted at a second between both ends. */
  readonly at: (second: number) => IAutoMovieStagingResult<IWanted>;
}

/** What is wanted at one second, as seen from the frame in which the wish is stated. */
interface IWanted {
  /** Where the movement stood before it was drawn to the line. */
  readonly original: IAutoMovieVector3;

  readonly place: IAutoMovieVector3;

  /** The attitude that the frame has on the way as it is without this. */
  readonly attitude: IAutoMovieQuaternion;

  /** Metres by which a place lies beside the line, less the part of them that the share leaves. */
  readonly beside: (place: IAutoMovieVector3) => number;
}
