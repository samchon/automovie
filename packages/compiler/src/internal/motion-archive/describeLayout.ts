import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import { createLayoutSample } from "./createLayoutSample";

/**
 * The digest of the form in which bytes are written.
 *
 * It is the digest of one encoded sample, so a change of the encoder or of the header
 * changes it without a version number that somebody has to remember. The sample is a few
 * hundred bytes, next to nothing beside the motion that is read or written with it, so nothing
 * is kept.
 */
export function describeLayout(): string {
  return AutoMovieGeometryPlainContentOperations.digestPlainContent(createLayoutSample());
}
