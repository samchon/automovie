import { AutoMovieGeometryPicture } from "@automovie/geometry";

/** The digest of a text in UTF-8. */
export function digestText(text: string): string {
  return AutoMovieGeometryPicture.digestAutoMovieBytes(
    new TextEncoder().encode(text),
  );
}
