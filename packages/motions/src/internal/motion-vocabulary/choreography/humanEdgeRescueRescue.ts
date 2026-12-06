import type {
  IAutoMovieMotionHumanEdgeRescue,
  IAutoMovieMotionHumanMutual,
} from "@automovie/interface";

/**
 * Both roles of an edge rescue over one scene: the rescuer catches and hauls,
 * the faller hangs, falls and is hauled.
 */
export const humanEdgeRescueRescue: IAutoMovieMotionHumanMutual<
  IAutoMovieMotionHumanEdgeRescue.IScene,
  IAutoMovieMotionHumanEdgeRescue.Role
> = {
  name: "rescue",
  roles: ["rescuer", "faller"],
  act: (
    role: IAutoMovieMotionHumanEdgeRescue.Role,
    params: IAutoMovieMotionHumanEdgeRescue.IScene,
    cast: Readonly<Record<IAutoMovieMotionHumanEdgeRescue.Role, string>>,
  ): IAutoMovieMotionHumanMutual.IAct => ({
    name: "edgeRescue",
    params: {
      ...params,
      role,
      partner: role === "rescuer" ? cast.faller : cast.rescuer,
    } satisfies IAutoMovieMotionHumanEdgeRescue.IParams,
  }),
};
