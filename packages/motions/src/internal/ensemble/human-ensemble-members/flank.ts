import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanFormation,
} from "@automovie/interface";

/**
 * The free members on a flank: file 0 first, then the last file of each block;
 * without a formation, the first and the last.
 */
export function flank(
  free: readonly IAutoMovieMotionHumanEnsemble.IMember[],
  formation: IAutoMovieMotionHumanFormation | undefined,
): IAutoMovieMotionHumanEnsemble.IMember[] {
  if (formation === undefined)
    return free.length < 2 ? [...free] : [free[0]!, free[free.length - 1]!];
  // Each block's last file among its free members.
  const last: number[] = [];
  for (const m of free)
    if (m.slot !== null)
      last[m.slot.block] = Math.max(last[m.slot.block] ?? 0, m.slot.file);
  return [
    ...free.filter(
      (m: IAutoMovieMotionHumanEnsemble.IMember): boolean => m.slot?.file === 0,
    ),
    ...free.filter(
      (m: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
        m.slot !== null &&
        m.slot.file !== 0 &&
        m.slot.file === last[m.slot.block],
    ),
  ];
}
