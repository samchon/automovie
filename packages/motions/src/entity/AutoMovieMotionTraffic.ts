import {
  AutoMovieEngineMotionPath,
  AutoMovieEngineMotionTraffic,
} from "@automovie/engine";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

/** Group drives on authored streets. */
export namespace AutoMovieMotionTraffic {
  /** A lane built from the route of an existing trajectory. */
  export interface ILane extends Omit<
    AutoMovieEngineMotionTraffic.ILane,
    "path"
  > {
    /** Its centreline in the direction of travel. Its original timing is unused. */
    trajectory: IAutoMovieMotionTrajectory.IPlan;
  }

  /** A street with traffic entering and leaving on the film clock. */
  export interface IStreet extends Omit<
    AutoMovieEngineMotionTraffic.IProps,
    "lanes"
  > {
    /** Centreline trajectories and lane connections. */
    lanes: readonly ILane[];
  }

  /** Per-vehicle drives or the traffic kernel's first refusal. */
  export type IResult = ReturnType<typeof AutoMovieEngineMotionTraffic.prepare>;

  /**
   * Stage traffic on the routes of existing lane trajectories.
   *
   * The lane trajectories supply road geometry in metres. Vehicles and signals
   * use the street's film seconds. Name lane connections by id, and measure
   * vehicle fronts, stop lines and crossing spans along their lanes.
   *
   * @returns Drives in vehicle order, with poses, lane and event readers, or
   *   the traffic kernel's refusal and how to repair its input.
   * @see {@link AutoMovieEngineMotionTraffic.prepare} for driving behaviour and admission.
   * @see {@link https://dev.epicgames.com/documentation/en-us/unreal-engine/city-sample-project-unreal-engine-demonstration | Unreal City Sample, traffic on a lane network}
   */
  export function street(props: IStreet): IResult {
    const lanes: AutoMovieEngineMotionTraffic.ILane[] = props.lanes.map(
      ({ trajectory, ...lane }: ILane): AutoMovieEngineMotionTraffic.ILane => ({
        ...lane,
        path: AutoMovieEngineMotionPath.fromPlan(trajectory),
      }),
    );
    return AutoMovieEngineMotionTraffic.prepare({ ...props, lanes });
  }
}
