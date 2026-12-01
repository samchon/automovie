import type { IAutoMovieMotionPropLaunch } from "@automovie/interface";

/*
 * A launched prop, with the aim and the flight it continues in, moved in time.
 * It is only moved, never scaled, since it falls under gravity; an aim's
 * seconds are its flight's own, so they stay.
 */
export function retimeHumanLaunch(
  launch: IAutoMovieMotionPropLaunch,
  offset: number,
): IAutoMovieMotionPropLaunch {
  return {
    ...launch,
    seconds: offset + launch.seconds,
    ...(launch.continues === undefined
      ? {}
      : { continues: retimeHumanLaunch(launch.continues, offset) }),
  };
}
