import type {
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerModel as Model,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

/** One end of a reach that the clock can measure before the action is placed. */
export type IAimedPoint = IAimedPoint.IPlain | IAimedPoint.IComposed;

/** Companion types of {@link IAimedPoint}. */
export namespace IAimedPoint {
  /** A point that is read as it is. */
  export type IPlain =
    | { readonly type: "world"; readonly frame: Frame }
    | { readonly type: "prop"; readonly entity: string; readonly site?: string }
    | { readonly type: "own"; readonly site: Model.IHumanoidSite["site"] };

  /** A place that is stated from other points. */
  export interface IComposed {
    readonly type: "composed";
    readonly target: Context.IData<Target>;
    /** The points that it is stated from. */
    readonly from: readonly IPlain[];
    /** Whether it reads the entered body of the performer. */
    readonly bodied: boolean;
    /** The body measures that its distances take, null for those of the performer. */
    readonly measures: readonly { readonly person: string | null; readonly name: keyof IAutoMovieBodyMeasure }[];
  }
}
