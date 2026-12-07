import type {
  IAutoMovieAngleRange,
  IAutoMovieFlexedAbduction,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

export function prepareAbductionRange(
  constraint: IAutoMovieJointConstraint,
): (flexion: number | null) => IAutoMovieAngleRange | null {
  const allowed: IAutoMovieAngleRange | null = constraint.abduction;
  const flexed: IAutoMovieFlexedAbduction | null | undefined =
    constraint.abductionFlexed;
  if (allowed === null || flexed === undefined || flexed === null)
    return (): IAutoMovieAngleRange | null => allowed;
  return (flexion: number | null): IAutoMovieAngleRange | null => {
    const raised: number = Math.min(
      1,
      Math.max(0, (flexion ?? 0) / flexed.flexion),
    );
    return raised === 0
      ? allowed
      : {
          min: allowed.min,
          max: allowed.max + (flexed.max - allowed.max) * raised,
        };
  };
}
