import type {
  IAutoMovieBuiltEnvironment, IAutoMovieCompiledEnvironment, IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironmentAnchor, IAutoMovieEnvironmentCollisionShape, IAutoMovieEnvironmentFixture,
  IAutoMovieEnvironmentLightSet, IAutoMovieEnvironmentRouteGraph, IAutoMovieEnvironmentSupport,
  IAutoMovieEnvironmentTrack, IAutoMovieHeightRule, IAutoMovieOpeningClearance, IAutoMoviePropSpec,
  IAutoMovieWallMount,
} from "@automovie/interface";

export interface IEnvironmentState {
  readonly layout: IAutoMovieCompiledEnvironment;
  readonly anchors: IAutoMovieEnvironmentAnchor[];
  readonly patches: IEnvironmentState.IPatch[];
  readonly collisions: IAutoMovieEnvironmentCollisionShape[];
  readonly lights: IAutoMovieEnvironmentLightSet.IEmitter[];
  readonly sets: IAutoMovieEnvironmentLightSet[];
  readonly drawings: IAutoMovieCompilerEnvironment.IDraw[];
  readonly instances: IAutoMovieCompilerEnvironment.IInstances[];
  readonly props: IAutoMoviePropSpec[];
  readonly fixtures: Map<string, IAutoMovieEnvironmentFixture>;
  readonly tracks: Map<string, IAutoMovieEnvironmentTrack>;
  readonly portals: IAutoMovieEnvironmentRouteGraph.IPortal[];
  readonly links: IAutoMovieEnvironmentRouteGraph.ILink[];
  readonly buildings: IAutoMovieBuiltEnvironment[];
  readonly mounts: IAutoMovieWallMount[];
  readonly clearances: IAutoMovieOpeningClearance[];
}

export namespace IEnvironmentState {
  export interface IPatch {
    readonly support: IAutoMovieEnvironmentSupport;
    readonly rule: IAutoMovieHeightRule;
    readonly walkable: boolean;
    readonly finish: boolean;
    readonly headroom?: number;
  }
}
