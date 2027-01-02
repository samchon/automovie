import type { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  AutoMovieEnvironmentFindingKind,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieResult,
  IAutoMovieStaging,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { ICompilationInput } from "../motion-archive/ICompilationInput";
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

  /** Scope private bindings to the exact inline staging during compilation. */
  readonly withPartSceneRidingSupports?: <T>(
    staging: IAutoMovieStaging,
    bindings: IServiceHost.PartSceneBindings,
    fn: () => T,
  ) => T;
  readonly readPartSceneRidingSupports?: (staging: IAutoMovieStaging) => IServiceHost.PartSceneBindings | undefined;
}

export namespace IServiceHost {
  export type PartSceneBindings = Pick<ICompilationInput, "ridingSupports" | "attachmentPairs">;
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
