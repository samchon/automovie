import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import { createLayoutSample } from "./createLayoutSample";

let layout: string | undefined;

/**
 * The digest of the form in which bytes are written, made once.
 *
 * It is the digest of one encoded sample, so a change of the encoder or of the header
 * changes it without a version number that somebody has to remember.
 */
export function describeLayout(): string {
  layout ??= Plain.digestPlainContent(createLayoutSample());
  return layout;
}
