import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

export type ReadTraceFrame = (
  instant: Reader.IInstant,
  owner: Reader.ISubject,
) => Result<Frame, Finding, null>;
