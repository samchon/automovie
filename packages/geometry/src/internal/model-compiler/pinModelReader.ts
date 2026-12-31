import type {
  IAutoMovieCompilerFinding,
  IAutoMovieModelReader,
  IAutoMoviePreparedModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartPoseReader } from "../../model/IAutoMovieGeometryPartPoseReader";
import { familyFinding } from "../family/familyFinding";
import { freezeData } from "../model-runtime/freezeData";
import { copyPlainContent } from "../plain-content/copyPlainContent";

/** Own both views for one revision and drop both sets of prepared operations on close. */
export function pinModelReader(
  revision: number,
  joints: IAutoMovieModelReader["joints"],
  model?: IAutoMovieModelReader,
  parts?: IAutoMovieGeometryPartPoseReader,
): IAutoMoviePreparedModelReader {
  type Request = IAutoMovieModelReader.IRequest;
  type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>, T | null>;
  let closed: boolean = false;
  const coordinates: IAutoMovieModelReader["joints"] = model?.joints ?? copyPlainContent(joints);
  if (!model) freezeData(coordinates);

  function unavailable(): IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>> {
    return {
      success: false, value: null,
      errors: [familyFinding("model.reader", closed ? "stale" : "reference", [], null,
        closed ? "This model reader was closed." : "This projection was not prepared.",
        "Prepare an open reader with the requested projection.")],
    };
  }
  function batch<const T extends readonly Request[]>(requests: T): IAutoMovieModelReader.IBatch<T>;
  function batch(requests: readonly Request[]): readonly Result<IAutoMovieModelReader.ISample>[] {
    return model ? model.batch(requests) : requests.map(unavailable);
  }
  const reader: IAutoMoviePreparedModelReader = {
    revision,
    joints: coordinates,
    read: <T extends Request>(request: T): Result<IAutoMovieModelReader.ISampleOf<T>> =>
      model ? model.read(request) : unavailable(),
    batch,
    pose: (values, from) => parts ? parts.pose(values, from) : unavailable(),
    ...(parts && { webs: (values: Readonly<Record<string, number>>) =>
      parts ? parts.webs(values) : unavailable() }),
    close(): void {
      closed = true;
      model = undefined;
      parts = undefined;
    },
  };
  return Object.freeze(reader);
}
