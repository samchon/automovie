import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedInstant,
} from "@automovie/interface";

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
    for (const { statement, address, from } of staging.statements)
      if (
      statement.type ===
      "instant"
    )
      this.add(from, address);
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
  ): number {
    const second: number = this.schedule.seconds[moment]!;
    const { start, end } = this.interval;
    const number: number = this.instants.push({ statement, second: second >= start && second <= end ? second : null }) -
      1;
    if (!this.numbers.has(moment)) this.numbers.set(moment, number);
    return number;
  }
}
