import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePreparedModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieGeometryModelSweep } from "../../model/IAutoMovieGeometryModelSweep";
import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { modelReader } from "../model-runtime/modelReader";
import { modelResult } from "../model-runtime/modelResult";
import { finishPartMass } from "../part-model/finishPartMass";
import { preparePartReader } from "../part-model/preparePartReader";
import { PART_SWEEP } from "./PART_SWEEP";
import { partModelRecord } from "./partModelRecord";
import { pinModelReader } from "./pinModelReader";

/** A pose-only request keeps the public joint table without preparing drawings or collision geometry. */
export function prepareCompiledPart(
  service: (IAutoMovieCompilerModel & { readonly [PART_SWEEP]?: IAutoMovieGeometryModelSweep.Read }) | undefined,
  compiled: IAutoMovieGeometryPartCompiled,
  request: IAutoMoviePreparedModelReader.IPartRequest,
  revision: number,
): IAutoMovieResult<
  IAutoMoviePreparedModelReader,
  IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  IAutoMoviePreparedModelReader | null
> {
  return modelResult("model.prepare", (issues) => {
    const preparation = request.model;
    const parts = preparePartReader(compiled, request);
    if (!preparation || (!preparation.tables.length && !preparation.sites.length))
      return pinModelReader(revision, compiled.joints, undefined, issues.take(parts));
    if (parts.warnings) issues.warnings.push(...parts.warnings);
    if (!parts.success) issues.errors.push(...parts.errors);
    const record = partModelRecord(preparation.tables.includes("repose")
      ? finishPartMass(compiled, "model") : compiled);
    const model: IAutoMovieModelReader = modelReader(
      record, preparation, issues, undefined, undefined, service?.[PART_SWEEP],
    );
    return pinModelReader(revision, compiled.joints, model, parts.value ?? undefined);
  });
}
