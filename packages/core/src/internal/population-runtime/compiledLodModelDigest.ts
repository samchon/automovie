import type { IAutoMovieModel } from "@automovie/interface";

import { AutoMovieCoreRenderTarget } from "../../render/AutoMovieCoreRenderTarget";
import { AutoMovieCoreCanonicalJson } from "../../text/AutoMovieCoreCanonicalJson";

export function compiledLodModelDigest(
  models: ReadonlyMap<string, IAutoMovieModel>,
  id: string,
): string {
  const model: IAutoMovieModel | undefined = models.get(id);
  if (model === undefined)
    return AutoMovieCoreRenderTarget.autoMovieRenderDigest(
      AutoMovieCoreCanonicalJson.canonicalize({ id, missing: true }),
    );
  try {
    return AutoMovieCoreRenderTarget.autoMovieRenderDigest(
      AutoMovieCoreCanonicalJson.canonicalize(model),
    );
  } catch {
    return AutoMovieCoreRenderTarget.autoMovieRenderDigest(
      AutoMovieCoreCanonicalJson.canonicalize({ id, unencodable: true }),
    );
  }
}
