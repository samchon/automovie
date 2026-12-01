/**
 * Synchronous access to the resident bytes of an external glTF buffer or image.
 *
 * The host receives the exact declared non-data URI and returns borrowed bytes,
 * or `null` when unavailable; keep them stable until inspection returns or
 * throws. Called once per external declaration, repeated URIs included. Ingest
 * performs no fetching or caching.
 *
 * @param uri Exact non-data URI from the inspected glTF declaration. @returns
 * Borrowed resident bytes or `null`; the payload gate checks declared buffer
 * lengths and nonempty image data.
 */
export type AutoMovieExternalModelResourceResolver = (
  uri: string,
) => Uint8Array | null;
