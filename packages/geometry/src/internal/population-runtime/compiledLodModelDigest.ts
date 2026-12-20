import { AutoMovieGeometryCanonicalJson } from "../../text/AutoMovieGeometryCanonicalJson";
import { AutoMovieGeometryRenderTarget } from "../../render/AutoMovieGeometryRenderTarget";
import type { IAutoMovieModel } from "@automovie/interface";

export function compiledLodModelDigest(
  models: ReadonlyMap<string, IAutoMovieModel>,
  id: string,
): string {
  const model: IAutoMovieModel | undefined = models.get(id);
  if (model === undefined)
    return AutoMovieGeometryRenderTarget.autoMovieRenderDigest(
      AutoMovieGeometryCanonicalJson.canonicalize({ id, missing: true }),
    );
  try {
    return AutoMovieGeometryRenderTarget.autoMovieRenderDigest(
      AutoMovieGeometryCanonicalJson.canonicalize(model),
    );
  } catch {
    return AutoMovieGeometryRenderTarget.autoMovieRenderDigest(
      AutoMovieGeometryCanonicalJson.canonicalize({ id, unencodable: true }),
    );
  }
}
