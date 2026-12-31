import type { IAutoMovieCompilerModel, IAutoMovieModelPublication } from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import { PUBLISH_PART } from "../model-runtime/PUBLISH_PART";
import { finishPartMass } from "../part-model/finishPartMass";
import { partModelRecord } from "./partModelRecord";

/** Retain both projections in the installation that owns the publication. */
export function publishCompiledPart(
  service: IAutoMovieCompilerModel & {
    [PUBLISH_PART]?: (
      record: IModelRecord, parts: IAutoMovieGeometryPartCompiled, revision: number,
    ) => IAutoMovieModelPublication;
  },
  compiled: IAutoMovieGeometryPartCompiled,
  revision: number,
): IAutoMovieModelPublication {
  const publish = service[PUBLISH_PART];
  if (!publish) throw new Error("Missing installed model service");
  const finished: IAutoMovieGeometryPartCompiled = finishPartMass(compiled, "model");
  return publish(partModelRecord(finished), finished, revision);
}
