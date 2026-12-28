import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathPlaying } from "../../services/AutoMovieKinematicsPathPlaying";
import type { IPasses } from "../leg-solving/IPasses";
import type { IPlayedWay } from "../way-playing/IPlayedWay";
import type { IWay } from "../way-playing/IWay";
import { playWay } from "../way-playing/playWay";
import { rollLimit } from "../way-playing/rollLimit";
import type { IAskedDuration } from "./IAskedDuration";
import { boundPieces } from "./boundPieces";
import { missingTime } from "./missingTime";

/**
 * Bound the time of each way whose bank would change faster than its rig allows.
 *
 * How fast a bank changes is known only when the way is played, so this stands behind the
 * first seconds and before any pose. The times are set again with what it answers. Where a
 * stated second leaves no more time, the bank is played as fast as it has to be and is told.
 *
 * A bank that its author keys asks for time between two of its keys. One that balances the
 * turning follows from the speed: on a flat bend it falls with the square of the time and its
 * rate with the third power. So one way played tells the time. On a steep bank it may still
 * lack a little, and the bank is then played as fast as it has to be and is told.
 */
export function boundBanks(props: {
  readonly passes: Pick<IPasses, "layWay" | "timeWay" | "playWay">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly seconds: Float64Array;
  readonly ways: readonly IWay[];
  readonly played?: Map<
    number,
    {
      readonly way: IWay;
      readonly played: IPlayedWay;
      readonly findings: readonly IPasses.IFinding[];
    }
  >;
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

    const heard: IBanked[] = [];
    const findings: IPasses.IFinding[] = [];
    const played = playWay({
      passes: {
        layWay: (unit, asked) => passes.layWay(`${unit}/bank`, asked),
        timeWay: (unit, asked) => passes.timeWay(`${unit}/bank`, asked),
        playWay: (unit, asked) => {
          const answer: ReturnType<IPasses["playWay"]> = passes.playWay(`${unit}/bank`, asked);
          const { bank, begin } = asked;
          const { roll } = answer.value;
          if (bank !== null && roll !== null) heard.push({ roll, bank, begin });
          return answer;
        },
        // Whatever is wrong with the way is told where it is played for good.
        tell: (finding) => {
          if (props.played !== undefined) findings.push(finding);
        },
      },
      staging,
      way,
      seconds,
    });
    if (played.success && props.played !== undefined)
      props.played.set(way.statement, { way, played: played.value, findings });
    const now: IBanked | undefined = played.success ? heard.at(-1) : undefined;
    if (now === undefined) return [];
    if (!("type" in now.bank))
      return boundPieces({ statement: way.statement, curve: now.bank, begin: now.begin, moments, seconds, limit, tolerance });
    // What lacks less time than the tolerance is no violation.
    const missing: number = missingTime(now.roll, most, 3, duration);
    if (missing <= tolerance) return [];
    return [{
      statement: way.statement,
      bound: { from, to, least: duration + missing, most: Infinity, prefers: null, statement: null, limit },
    }];
  });
}

/** A way as it is played in its present time. */
interface IBanked {
  /** Origin of the clock used for both the progress and the bank. */
  readonly begin: number;

  /** How fast its bank changes at most, degrees per second. */
  readonly roll: number;

  /** What it was asked to bank by. */
  readonly bank: NonNullable<AutoMovieKinematicsPathPlaying.IProps["bank"]>;
}
