import { AutoMovieGeometryMotionSampling, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAimFrame,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFaults } from "./IFaults";
import type { IMovementPart } from "./IMovementPart";
import type { IPlaceState } from "./IPlaceState";
import { movementParts } from "./movementParts";
import { prepareSight } from "./prepareSight";
import { searchFaults } from "./searchFaults";
import { sizeRow } from "./sizeRow";
import { weighRows } from "./weighRows";

/** Degrees per second at the begin, the middle and the end of a span. */
type Speeds = readonly [number, number, number];

/**
 * Find whether a frame has turned as often on its way to a wish as the wish says.
 *
 * Two attitudes do not tell it, so the turning speed along the stated axis is summed up from
 * the second at which nothing held the body any more, to within the tolerance of an angle. Every
 * part of the movement between two knots is one smooth piece, so a steady turn needs few readings.
 *
 * What remains beside the whole turns is at most half a turn to either side. A part turn of
 * exactly half belongs to both counts.
 *
 * @param since The second from which the turns count.
 */
export function turnCountFaults(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  { axis, count }: IAutoMovieStagingAimFrame.ITurns,
  since: number,
  second: number,
): IFaults {
  const { staging } = props;
  const { angle } = staging.staging.tolerance;
  const one: IAutoMovieResolvedStatement = staging.statements[number]!;
  const frames: readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame] = [
    one.frames[0]!,
    one.frames[1]!,
  ];
  const see: ReturnType<typeof prepareSight> = prepareSight(props, number, frames);
  const speedAt = (
    at: number,
    side: AutoMovieCompilerSide,
  ): number | string => {
    const seen: IPlaceState | string = see(at, side);
    return typeof seen === "string"
      ? seen
      : AutoMovieGeometryVector3.dot(axis, seen.velocity.angular);
  };
  /** Halve a span until both halves say the same as the whole, at most down to a picture. */
  const turnOver = (
    from: number,
    to: number,
    [first, middle, last]: Speeds,
  ): number | string => {
    const half: number = (from + to) / 2;
    const left: number | string = speedAt((from + half) / 2, "right");
    if (typeof left === "string") return left;
    const right: number | string = speedAt((half + to) / 2, "right");
    if (typeof right === "string") return right;
    const early: Speeds = [first, left, middle];
    const late: Speeds = [middle, right, last];
    const halves: number = simpson(half - from, early) + simpson(to - half, late);
    // Halving divides the error of the rule by 16, so the halves err by a fifteenth of the difference.
    const error: number =
      Math.abs(halves - simpson(to - from, [first, middle, last])) / 15;
    if (
      to - from <= AutoMovieGeometryMotionSampling.FRAME_STEP ||
      error <= (angle * (to - from)) / (second - since)
    )
      return halves;
    const begun: number | string = turnOver(from, half, early);
    if (typeof begun === "string") return begun;
    const ended: number | string = turnOver(half, to, late);
    return typeof ended === "string" ? ended : begun + ended;
  };
  const turnDuring = ({ start, end, still }: IMovementPart): number | string => {
    if (still) return 0;
    const first: number | string = speedAt(start, "right");
    if (typeof first === "string") return first;
    const middle: number | string = speedAt((start + end) / 2, "right");
    if (typeof middle === "string") return middle;
    const last: number | string = speedAt(end, "left");
    if (typeof last === "string") return last;
    return turnOver(start, end, [first, middle, last]);
  };

  return searchFaults({
    parts: [{ start: second, end: second, still: true }],
    side: "left",
    read: () => {
      let turned: number = 0;
      for (
        const part of
        movementParts(props, one, frames, [], [], { start: since, end: second })
      ) {
        const turn: number | string = turnDuring(part);
        if (typeof turn === "string") return turn;
        turned += turn;
      }
      return weighRows(second, [
        sizeRow(
          "turns",
          "deg",
          turned,
          [360 * count - 180, 360 * count + 180],
          angle,
        ),
      ]);
    },
  });
}

/** Turn during a span by Simpson's rule, exact up to a cubic. */
function simpson(length: number, [first, middle, last]: Speeds): number {
  return (length * (first + 4 * middle + last)) / 6;
}
