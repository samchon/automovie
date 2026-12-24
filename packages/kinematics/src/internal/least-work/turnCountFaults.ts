import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAimFrame,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsFrameVariation } from "../../services/AutoMovieKinematicsFrameVariation";
import type { IFaults } from "./IFaults";
import type { IPlaceState } from "./IPlaceState";
import { carriedRelations } from "./carriedRelations";
import { movementCuts } from "./movementCuts";
import { searchFaults } from "./searchFaults";
import { seeFrame } from "./seeFrame";
import { sizeRow } from "./sizeRow";
import { weighRows } from "./weighRows";

/**
 * Find whether a frame has turned as often on its way to a wish as the wish says.
 *
 * Two attitudes do not tell it, so the turning speed along the stated axis is summed up from
 * the second at which nothing held the body any more. A sum of trapezoids over parts of the
 * length `h` errs by at most `h * h / 12` for each second and each unit of the second rate of
 * that speed. That bound gives the number of parts, so the sum is known to a share of the
 * tolerance.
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
  const { staging, pieces } = props;
  const { angle } = staging.staging.tolerance;
  const one: IAutoMovieResolvedStatement = staging.statements[number]!;
  const frames: readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame] = [
    one.frames[0]!,
    one.frames[1]!,
  ];
  const speedAt = (
    at: number,
    side: AutoMovieCompilerSide,
  ): number | string => {
    const seen: IPlaceState | string = seeFrame(
      props,
      number,
      frames,
      at,
      side,
    );
    return typeof seen === "string"
      ? seen
      : AutoMovieGeometryVector3.dot(axis, seen.velocity.angular);
  };
  const turnDuring = (interval: IAutoMovieMotionInterval): number | string => {
    const found = AutoMovieKinematicsFrameVariation.bound({
      staging,
      pieces,
      tracks: props.tracks ?? [],
      frame: frames[1],
      in: frames[0],
      interval,
      relations: carriedRelations(
        props,
        frames,
        (interval.start + interval.end) / 2,
      ),
    });
    if (!found.success) return found.errors[0]!.reason;
    const { axes } = found.value;
    const bend: number = (axes[2]! +
      3 * axes[0]! * axes[1]!) *
      AutoMovieGeometryMath.degrees(1);
    if (bend === Infinity)
      return "How evenly this frame turns has no bound here, so its turns are not counted.";
    const seconds: number = interval.end - interval.start;
    const parts: number = Math.max(
      1,
      Math.ceil(
        seconds * Math.sqrt((bend * (second - since)) / (12 * SHARE * angle)),
      ),
    );
    let sum: number = 0;
    for (let index: number = 0; index <= parts; ++index) {
      const speed: number | string = speedAt(
        index === parts
          ? interval.end
          : interval.start + (seconds * index) / parts,
        index === parts ? "left" : "right",
      );
      if (typeof speed === "string") return speed;
      sum += index === 0 || index === parts ? speed / 2 : speed;
    }
    return (sum * seconds) / parts;
  };

  return searchFaults({
    seconds: [second],
    shortest: 0,
    side: "left",
    read: () => {
      const cuts: readonly number[] = movementCuts(props, one, frames, [], {
        start: since,
        end: second,
      });
      let turned: number = 0;
      for (let index: number = 1; index < cuts.length; ++index) {
        const part: number | string = turnDuring({
          start: cuts[index - 1]!,
          end: cuts[index]!,
        });
        if (typeof part === "string") return part;
        turned += part;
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
    enclose: (): string => "The number of turns belongs to one second.",
  });
}

/** Share of the tolerance to which the whole turn is known. */
const SHARE: number = 0.1;
