import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

export type ReadTraceFrame = (
  instant: Reader.IInstant,
  owner: Reader.ISubject,
) => Result<Frame, Finding, null>;
