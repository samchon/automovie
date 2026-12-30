import type { IAutoMovieCompilerStaging } from "@automovie/interface";

import type { traceRequest } from "./traceRequest";

/** A lazy staging report and the reads required to produce its findings. */
export type IReportRead = traceRequest.IResult<ReturnType<IAutoMovieCompilerStaging["report"]>>;
