import type {
  IAutoMovieMotionHumanBreath as Breath,
  IAutoMovieCompilerQueryContext as Context,
} from "@automovie/interface";

/** Seconds of the rise, and of a recovery that states none: Whipp and Ward 1990, Med. Sci. Sports Exerc. 22:62. */
const ONSET_SECONDS: number = 60;

/** How hard the bouts drive the breath at a second, and how deep that makes it. */
export function breathDemand(
  exertion: readonly Context.IData<Breath.IExertion>[],
  second: number,
): breathDemand.IOutput {
  const drive: number = Math.max(
    0,
    ...exertion.map((bout) => readDrive(bout, second)),
  );
  return { drive, depth: 1 + (breathDemand.DEEPEST - 1) * drive };
}

export namespace breathDemand {
  export interface IOutput {
    /** From 0 at rest to 1 at the hardest exercise. */
    readonly drive: number;

    /** The depth of a breath, in resting breaths. */
    readonly depth: number;
  }

  /**
   * The depth of a breath against rest at the hardest exercise: Loe, Steinshamn
   * and Wisloff 2014, PLoS ONE 9:e113884.
   */
  export const DEEPEST: number = 5;
}

/** How hard a bout drives the breath: it rises from its start and falls away over its recovery. */
function readDrive(
  { start, end, level, recovery = ONSET_SECONDS }: Context.IData<Breath.IExertion>,
  second: number,
): number {
  if (start !== undefined && second <= start) return 0;
  const missing: number = start === undefined
    ? 0
    : Math.max(0, 1 - (Math.min(second, end) - start) / ONSET_SECONDS);
  const left: number = Math.max(0, 1 - Math.max(0, second - end) / recovery);
  return level * (1 - missing * missing * missing) * left * left * left;
}
