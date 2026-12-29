import type {
  AutoMovieStagingFindingKind,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";

import type { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { COMPILATION } from "../motion-archive/COMPILATION";
import { recordStagingReport } from "./recordStagingReport";
import { registerStaging } from "./registerStaging";

/**
 * Register all staging compilation passes and lazy report/load readers on one session.
 */
export function openStagingCompilation(
  props: AutoMovieCompilerStagingCompilation.IProps,
): AutoMovieCompilerStagingCompilation.IOperations {
  const operations = registerStaging(props);
  const identity = ({ staging }: AutoMovieCompilerStagingCompilation.IRequest): string =>
    staging.id;
  const run = props.records.record<
    AutoMovieCompilerStagingCompilation.IRequest,
    IAutoMovieStagingCompilation,
    AutoMovieStagingFindingKind,
    IAutoMovieStagingCompilation | null
  >({
    name: COMPILATION,
    frozen: true,
    settled: true,
    identity,
    compute: operations.normalized.compile,
  });
  return {
    motion: operations.motion,
    prepareLoads: operations.prepareLoads,
    loads: operations.loads,
    ...recordStagingReport(props.records, run, operations.normalized.report, identity),
  };
}
