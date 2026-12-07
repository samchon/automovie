import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

/** Read each degree's latest begun writer in first-writer order while placement remains open. */
export function readProvisionalHumanObjectTravel(
  ordered: readonly IAutoMovieMotionHumanPerformanceState.IWriter[],
  t: number,
): Record<string, number> | undefined {
  if (ordered.length === 0) return undefined;
  const out: Record<string, number> = {};
  const ahead: number = ordered.findIndex(
    (w: IAutoMovieMotionHumanPerformanceState.IWriter): boolean => w.start > t,
  );
  const begun: readonly IAutoMovieMotionHumanPerformanceState.IWriter[] =
    ahead === -1 ? ordered : ordered.slice(0, ahead);
  begun.forEach(
    (
      first: IAutoMovieMotionHumanPerformanceState.IWriter,
      i: number,
    ): void => {
      function drives(
        w: IAutoMovieMotionHumanPerformanceState.IWriter,
      ): boolean {
        return w.leader === first.leader;
      }
      if (begun.findIndex(drives) !== i) return;
      const w: IAutoMovieMotionHumanPerformanceState.IWriter =
        [...begun].reverse().find(drives)!;
      out[w.articulation] = w.travel(Math.min(t, w.end));
    },
  );
  return out;
}
