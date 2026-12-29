import type {
  IAutoMovieCompilerDependency,
  IAutoMovieCompilerSelection,
  IAutoMovieCompilerStaging,
  IAutoMovieStagingReport,
} from "@automovie/interface";

import type { IFilmFinding } from "../diagnostics/IFilmFinding";
import type { prepareStagedInstant } from "../staged/prepareStagedInstant";
import type { traceRequest } from "./traceRequest";

export type IReportRead = traceRequest.IResult<ReturnType<IAutoMovieCompilerStaging["report"]>>;

/** A scene as it was compiled once, for every shot that shows it or a later one. */
export interface ICompiledScene {
  readonly staging: IAutoMovieCompilerSelection<"staging">;
  /** What the compiler was asked, with the motion at whose state the scene begins. */
  readonly asked: IAutoMovieCompilerStaging.IRequest;
  readonly result: ReturnType<IAutoMovieCompilerStaging["compile"]>;
  /** Lazy staging-report reader used only if a motion-only scene hits an unreached moment. */
  readonly readReport?: () => Pick<IAutoMovieStagingReport, "statements"> | null;
  /** Shared read, charged only to a consumer that requested it. */
  readonly reportRead?: IReportRead;
  /** The preceding report this particular handoff required. */
  readonly handoffReport?: IReportRead;
  /** Opened only if a shot or later scene needs a named moment. */
  instant?: ReturnType<typeof prepareStagedInstant>;
  /** The scene right before it. Null where nothing went before. */
  readonly earlier: ICompiledScene | null;
  /** Traced Compiler dependencies covering this compiled scene and its earlier chain. */
  readonly dependencies?: readonly IAutoMovieCompilerDependency[];
  /** What is wrong with the moment of the earlier scene at which it begins. */
  readonly faults: readonly Pick<
    IFilmFinding,
    "value" | "expected" | "reason" | "fix"
  >[];
}
