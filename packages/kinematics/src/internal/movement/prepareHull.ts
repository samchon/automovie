import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieEntity,
  IAutoMovieMotionGuideTrajectory,
  IAutoMovieMotionPose,
  IAutoMovieVehicleHull,
} from "@automovie/interface";

import type { IRoute } from "./IRoute";
import { prepareHullSurface } from "./prepareHullSurface";
import { prepareRowers } from "./prepareRowers";
import { sampleRoute } from "./sampleRoute";

/** Read the hull and all its rowers from the same route sample. */
export function prepareHull(
  route: IRoute,
  rig: IAutoMovieEntity.IPrepared,
  hull: IAutoMovieVehicleHull,
  guide: Context.IData<IAutoMovieMotionGuideTrajectory>,
  independent: ReadonlySet<string>,
) {
  const place = prepareHullSurface(hull.samples, guide.surface);
  if (!place) return null;
  const rowers = guide.rowing &&
    prepareRowers(route, rig, hull, guide.rowing, independent);
  if (rowers === null) return null;
  return {
    root: (t: number) => place(sampleRoute(route, t), t),
    pose(t: number, travels: Record<string, number>): IAutoMovieMotionPose {
      const sample = sampleRoute(route, t);
      rowers?.drive(sample, t, travels);
      return { root: place(sample, t), links: {}, travels: { ...travels } };
    },
    cycles: rowers ? [rowers.cycle] : [],
  };
}
