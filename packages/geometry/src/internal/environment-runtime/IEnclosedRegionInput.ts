import type {
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentOutline,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Specification of a standalone enclosed or partially open region (#8812). */
export interface IEnclosedRegionInput {
  /** Optional extruded prism geometry. */
  readonly extrude?: {
    readonly outline: IAutoMovieEnvironmentOutline;
    readonly base?: number;
    readonly height: number;
    readonly openTop?: boolean;
    readonly floor?: IAutoMovieEnvironmentFinish;
    readonly ceiling?: IAutoMovieEnvironmentFinish;
    readonly wall?: IAutoMovieEnvironmentFinish;
  };
  /** Optional section swept along a 3D path, joined with `extrude` where they meet. */
  readonly sweep?: {
    readonly path: readonly IAutoMovieVector3[];
    readonly section: readonly IAutoMovieVector2[];
    readonly closed?: boolean;
    readonly finish?: IAutoMovieEnvironmentFinish;
  };
  /** Optional parent region path when declared as inside another region. */
  readonly inside?: readonly [string, ...string[]];
  /** Optional explicit side overrides, open sides, or moving closing walls. */
  readonly sides?: readonly {
    readonly id: string;
    /** Edge index of the extruded outline (0-based) or cap name ("start" | "end") affected. */
    readonly edgeIndex?: number;
    /** Unclosed open width along this side in metres (> 0 keeps the side open and lists it). */
    readonly openWidth?: number;
    /** Optional moving-wall closure span: gap interpolates linearly from `start` to `end` by `fraction`. */
    readonly travel?: {
      readonly start: number;
      readonly end: number;
      readonly fraction: number;
    };
    /** Optional explicit finish override for this side. */
    readonly finish?: IAutoMovieEnvironmentFinish;
    /** Optional anchor path of a placed part closing this side. */
    readonly part?: readonly [string, ...string[]];
  }[];
  /** Optional floor sites declared inside the region. */
  readonly sites?: readonly {
    readonly id: string;
    readonly outline: IAutoMovieEnvironmentOutline;
    readonly height?: number;
    readonly finish?: IAutoMovieEnvironmentFinish;
  }[];
  /** Optional world frame override (defaults to identity). */
  readonly frame?: IAutoMovieRigidTransform;
}
