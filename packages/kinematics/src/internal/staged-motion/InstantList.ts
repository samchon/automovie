import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedInstant,
} from "@automovie/interface";

import { beforeCut } from "./beforeCut";

/**
 * The instants of a motion: those that the staging declares, and behind them each other
 * moment that a frame of a relation reads. One that the motion does not reach has no second.
 */
export class InstantList {
  /** The instants by their number. */
  public readonly instants: IAutoMovieStagedInstant[] = [];

  private readonly numbers: Map<number, number> = new Map();

  public constructor(
    private readonly staging: IAutoMovieResolvedStaging,
    private readonly schedule: IAutoMovieResolvedSchedule,
    private readonly interval: IAutoMovieMotionInterval,
  ) {
    for (const one of staging.statements) {
      if (one.statement.type !== "instant" || one.from < 0) continue;
      // A fixed clock remains a reference even when its action is cancelled.
      // Relative beats and event instants belong to the action that reaches them.
      const cancelled = one.statement.at?.type !== "second" &&
        !beforeCut(one, schedule.seconds, schedule.seconds[one.from]!);
      this.add(one.from, one.address, cancelled);
    }
  }

  /** The frame with the numbers of these instants in place of those of its moments. */
  public number(frame: IAutoMovieResolvedFrame): IAutoMovieResolvedFrame {
    if (frame.type !== "derived") return frame;
    const { moment } = frame;
    const known: number | undefined = this.numbers.get(moment);
    return {
      ...frame,
      of: frame.of.map((one) => this.number(one)),
      moment: moment < 0
        ? -1
        : (known ?? this.add(moment, this.staging.moments[moment]!.statement ?? { path: [], passes: [] })),
    };
  }

  private add(
    moment: number,
    statement: IAutoMovieStagedInstant["statement"],
    cancelled = false,
  ): number {
    const second: number = this.schedule.seconds[moment]!;
    const { start, end } = this.interval;
    const reached = !cancelled && second >= start && second <= end;
    const number = this.instants.push({ statement, second: reached ? second : null }) - 1;
    // A group can cancel one name of a shared clock while another name still occurs.
    const prior = this.numbers.get(moment);
    if (prior === undefined || (reached && this.instants[prior]!.second === null))
      this.numbers.set(moment, number);
    return number;
  }
}
