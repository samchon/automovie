import type { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  AutoMovieEnvironmentFindingKind,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieResult,
  IAutoMovieStagingRidingSupport,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IDatabase } from "../records/IDatabase";
import type { IRegisteredKind } from "./IRegisteredKind";
import type { IPartModelQueries } from "./part-model/IPartModelQueries";

/** What a session lends to the installer of a family beside its registry. */
export interface IServiceHost {
  /** The environment family publishes its selected waters to the staging reader. */
  readonly waters?: {
    read?: IServiceHost.ReadWaters;
  };
  readonly database: IDatabase;
  readonly identity: AutoMovieCompiler.IProps["identity"];
  readonly kinds: ReadonlyMap<string, IRegisteredKind>;
  readonly providers: () => readonly IAutoMovieCompilerModelProvider[];
  readonly environmentKinds?: AutoMovieCompiler.IProps["environmentKinds"];

  /** Return a registry whose registered queries share only within `installation`. */
  readonly scopeRegistry: (installation: string) => IAutoMovieCompilerRegistry;

  /** Compute the installation token for a shared-store provider. */
  readonly identify: (
    generators?: readonly unknown[],
    modelFactories?: object,
    environmentKinds?: ReadonlyMap<string, unknown>,
  ) => string;

  /** Lazily register and return the session's shared `"part-model"` incremental queries. */
  readonly openPartModelQueries: (
    registry: IAutoMovieCompilerRegistry,
  ) => IPartModelQueries;

  /** Whether any installed model provider or generator declares `product` for `target`. */
  readonly hasModelProduct: (target: string, product: string) => boolean;

  /** Synchronously scope `partSpace.play` riding supports for one staging id within this session (#8811). */
  readonly withPartSceneRidingSupports?: <T>(
    stagingId: string,
    supports: readonly IAutoMovieStagingRidingSupport[],
    fn: () => T,
  ) => T;

  /** Read active `partSpace.play` riding supports for `stagingId` within this session (#8811). */
  readonly readPartSceneRidingSupports?: (
    stagingId: string,
  ) => readonly IAutoMovieStagingRidingSupport[] | undefined;
}

export namespace IServiceHost {
  export type Waters = Parameters<typeof AutoMovieGeometryEnvironment.prepareWaterQuery>[0]["waters"];
  export type ReadWaters = (
    request: IAutoMovieCompilerRequest,
    key: IAutoMovieCompilerEnvironment.IKey,
  ) => IAutoMovieResult<
    Waters,
    IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">,
    Waters | null
  >;
}
