import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { AutoMovieKinematicsNumberWriting } from "../../services/AutoMovieKinematicsNumberWriting";
import { changesDuring } from "./changesDuring";

/**
 * Read the stated load of a relation over a phase.
 *
 * No field behind the load names a moment, so the last moments of the relation are those of its
 * keys.
 *
 * @param seconds The second of each moment, not a number for one that never comes.
 * @returns `undefined` where nothing is stated, and `null` where no key of it ever comes.
 */
export function readContactLoad(
  { statement, moments }: Pick<IAutoMovieResolvedStatement, "statement" | "moments">,
  seconds: Float64Array,
  interval: IAutoMovieMotionInterval,
  second: number,
): IStatedLoad | null | undefined {
  if (statement.type !== "relation" || !statement.load) return undefined;
  const { load } = statement;
  const scalar = load.type === "share" ? load.share : load.normal;
  if (typeof scalar === "number")
    return { type: load.type, value: scalar, curve: null };
  const { start, end }: IAutoMovieMotionInterval = interval;
  // A curve needs a length to be written, and in a still pose its first value is read.
  const curve: IAutoMovieStagedCurve | null = AutoMovieKinematicsNumberWriting.write(
    {
      scalar,
      interval: end > start ? interval : { start, end: start + 1 },
      seconds: Array.from(
        moments.subarray(moments.length - scalar.keys.length),
        (moment) => seconds[moment]!,
      ),
    },
  );
  if (!curve) return null;
  const read: Float64Array = new Float64Array(1);
  Cubic.readStagedCurve(
    curve,
    second,
    second < end || end === start ? "right" : "left",
    read,
  );
  return {
    type: load.type,
    value: read[0]!,
    curve: end > start && changesDuring(curve, interval) ? curve : null,
  };
}

/** What a relation states of its load in a phase. */
interface IStatedLoad {
  readonly type: "share" | "force";

  /** Its number at the second that is asked. */
  readonly value: number;

  /** Its number over the phase, or `null` where that does not change. */
  readonly curve: IAutoMovieStagedCurve | null;
}
