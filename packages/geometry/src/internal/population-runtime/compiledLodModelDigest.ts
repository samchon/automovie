import type { IAutoMovieModel } from "@automovie/interface";

import { AutoMovieGeometryCanonicalJson } from "../../text/AutoMovieGeometryCanonicalJson";
import { AutoMovieGeometryTextDigest } from "../../text/AutoMovieGeometryTextDigest";

/**
 * Digest the model of one level by its content. A level without a model is digested as
 * a marked record of its id. A model that cannot be encoded as a whole is digested by
 * each field that can, with the others marked, so that a change of its content still
 * gives another digest.
 */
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
      AutoMovieGeometryCanonicalJson.canonicalize({
        id,
        unencodable: true,
        fields: Object.fromEntries(
          Object.entries(model).map(
            ([name, value]): [string, string | null] => [name, text(value)],
          ),
        ),
      }),
    );
  }
}

/** Canonical text of a value, or null without one. */
function text(value: unknown): string | null {
  try {
    return AutoMovieGeometryCanonicalJson.canonicalize({ value });
  } catch {
    return null;
  }
}
