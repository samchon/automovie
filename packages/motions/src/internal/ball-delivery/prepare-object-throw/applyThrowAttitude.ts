import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionPropLaunch,
  IAutoMovieProjectile,
} from "@automovie/interface";

/**
 * Attach a resolved flight attitude to every launch published by a prepared
 * throw, stripping `sphere` when the attitude turns the prop in flight (as
 * `prepareLaunchPropProjectile` reserves `sphere` for fixed-attitude balls).
 */
export function applyThrowAttitude(
  prepared: IAutoMovieMotionHumanPrepared,
  attitude: IAutoMovieProjectile.IAttitude | undefined,
): IAutoMovieMotionHumanPrepared {
  if (attitude === undefined || prepared.launches.length === 0) return prepared;
  const fixed: boolean = attitude.kind === "fixed";
  return {
    ...prepared,
    launches: prepared.launches.map(
      (launch: IAutoMovieMotionPropLaunch): IAutoMovieMotionPropLaunch => {
        if (fixed) return { ...launch, attitude };
        const { sphere: _sphere, ...rest } = launch;
        return { ...rest, attitude };
      },
    ),
  };
}
