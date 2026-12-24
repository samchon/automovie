import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";
import type { AutoMovieKinematicsPathPlaying } from "@automovie/kinematics";

import type { IAskedDuration } from "./IAskedDuration";
import type { IPasses } from "./IPasses";
import type { IWay } from "./IWay";
import { boundPieces } from "./boundPieces";
import { missingTime } from "./missingTime";
import { playWay } from "./playWay";
import { rollLimit } from "./rollLimit";

/**
 * Bound the time of each way whose bank would change faster than its rig allows.
 *
 * How fast a bank changes is known only when the way is played, so this stands behind the
 * first seconds and before any pose. The times are set again with what it answers. Where a
 * stated second leaves no more time, the bank is played as fast as it has to be and is told.
 *
 * A bank that its author keys asks for time between two of its keys. One that balances the
 * turning follows from the speed: on a flat bend it falls with the square of the time and its
 * rate with the third power. So the root of the third power is nearly a straight line over the
 * time, and a few ways played tell the least one. Its answer never lies below that.
 */
export function boundBanks(props: {
  readonly passes: Pick<IPasses, "layWay" | "timeWay" | "playWay">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly seconds: Float64Array;
  readonly ways: readonly IWay[];
}): readonly IAskedDuration[] {
  const { passes, staging, seconds, ways } = props;
  const { time: tolerance } = staging.staging.tolerance;
  return ways.flatMap((way): readonly IAskedDuration[] => {
    const limit: IAutoMovieStagingOpponentLimit | null = rollLimit(staging, way);
    const { statement, from, to, moments }: IAutoMovieResolvedStatement = staging.statements[way.statement]!;
    if (limit === null || statement.type !== "path") return [];
    const start: number = seconds[from]!;
    const duration: number = seconds[to]! - start;
    const most: number = limit.limit.value;

    let trials: number = 0;
    const play = (scale: number): ITrial | null => {
      const heard: ITrial[] = [];
      const name: string = `/bank/${trials++}`;
      const played = playWay({
        passes: {
          layWay: (unit, asked) => passes.layWay(unit + name, asked),
          timeWay: (unit, asked) => passes.timeWay(unit + name, asked),
          playWay: (unit, asked) => {
            const answer: ReturnType<IPasses["playWay"]> = passes.playWay(unit + name, asked);
            const { bank } = asked;
            const { roll } = answer.value;
            if (bank !== null && roll !== null)
              heard.push({ scale, roll, bank });
            return answer;
          },
          // Whatever is wrong with the way is told where it is played for good.
          tell: () => {},
        },
        staging,
        way,
        seconds: seconds.map((second, moment) => (moments.includes(moment) ? start + scale * (second - start) : second)),
      });
      return played.success ? (heard.at(-1) ?? null) : null;
    };

    const now: ITrial | null = play(1);
    if (now === null) return [];
    if (!("type" in now.bank))
      return boundPieces({ statement: way.statement, curve: now.bank, begin: start, moments, seconds, limit, tolerance });
    // What lacks less time than the tolerance is no violation.
    if (missingTime(now.roll, most, 3, duration) <= tolerance) return [];

    let short: ITrial = now;
    let long: ITrial | null = null;
    while (trials <= TRIALS) {
      if (
        long !== null && (long.roll >= most * (1 - CLOSENESS) || (long.scale - short.scale) * duration <= tolerance)
      )
        break;
      const next: ITrial | null = play(long === null ? (short.scale * short.roll) / most : between(short, long));
      if (next === null) break;
      if (next.roll <= most) long = next;
      else short = next;
    }
    if (long === null) return [];
    return [{
      statement: way.statement,
      bound: { from, to, least: long.scale * duration, most: Infinity, prefers: null, statement: null, limit },
    }];

    /** The time at which the bank keeps its limit, if the root of its rate is straight over the time. */
    function between(before: ITrial, after: ITrial): number {
      const rootOf = (roll: number): number => 1 / AutoMovieGeometryMath.pow(roll, 1 / 3);
      // A way without any bank has no such root, so the time between both is taken.
      if (after.roll === 0) return (before.scale + after.scale) / 2;
      const share: number = (rootOf(most * (1 - CLOSENESS / 2)) - rootOf(before.roll)) / (rootOf(after.roll) - rootOf(before.roll));
      return before.scale + Math.min(1, share) * (after.scale - before.scale);
    }
  });
}

/** How often a way is played to find its least time. */
const TRIALS: number = 8;

/** Share of the limit by which the least time may stay below it. */
const CLOSENESS: number = 1e-3;

/** A way as it is played in some time. */
interface ITrial {
  /** Its time over the present one. */
  readonly scale: number;

  /** How fast its bank changes at most, degrees per second. */
  readonly roll: number;

  /** What it was asked to bank by. */
  readonly bank: NonNullable<AutoMovieKinematicsPathPlaying.IProps["bank"]>;
}
