import { AutoMovieGeometryCanonicalJson } from "../../text/AutoMovieGeometryCanonicalJson";
import { AutoMovieGeometryTextDigest } from "../../text/AutoMovieGeometryTextDigest";
import type { IAutoMovieModel } from "@automovie/interface";

export function compiledLodModelDigest(
  models: ReadonlyMap<string, IAutoMovieModel>,
  id: string,
): string {
  const model: IAutoMovieModel | undefined = models.get(id);
  if (model === undefined)
    return AutoMovieGeometryTextDigest.sha256(
      AutoMovieGeometryCanonicalJson.canonicalize({ id, missing: true }),
    );
  try {
    return AutoMovieGeometryTextDigest.sha256(
      AutoMovieGeometryCanonicalJson.canonicalize(model),
    );
  } catch {
    return AutoMovieGeometryTextDigest.sha256(
      AutoMovieGeometryCanonicalJson.canonicalize({ id, unencodable: true }),
    );
  }
}
