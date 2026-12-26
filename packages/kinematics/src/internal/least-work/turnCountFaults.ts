import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAimFrame,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { seenSeconds } from "../motion-measuring/seenSeconds";
import type { IFaults } from "./IFaults";
import type { IMovementPart } from "./IMovementPart";
import type { IPlaceState } from "./IPlaceState";
import { movementParts } from "./movementParts";
import { prepareSight } from "./prepareSight";
import { searchFaults } from "./searchFaults";
import { sizeRow } from "./sizeRow";
import { weighRows } from "./weighRows";

/**
 * Find whether a frame has turned as often on its way to a wish as the wish says.
 *
 * Two attitudes do not tell it, so the turning speed along the stated axis is summed up from
 * the second at which nothing held the body any more, by trapezoids between the steps of the
 * pictures. Half a turn lies between two counts, which is far more than such a sum errs.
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
  const turnDuring = (part: IMovementPart): number | string => {
    if (part.still) return 0;
    const seconds: readonly number[] = seenSeconds(part, []);
    let turned: number = 0;
    let before: number = 0;
    for (const [index, at] of seconds.entries()) {
      const speed: number | string = speedAt(
        at,
        at < part.end ? "right" : "left",
      );
      if (typeof speed === "string") return speed;
      if (index > 0)
        turned += ((before + speed) / 2) * (at - seconds[index - 1]!);
      before = speed;
    }
    return turned;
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
