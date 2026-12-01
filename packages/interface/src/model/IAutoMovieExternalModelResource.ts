/**
 * One external URI whose resident bytes the builder must bind before ingest.
 *
 * Data URIs are decoded in place and never listed; only a URI that names a
 * sidecar file appears here. The ingest inspector creates caller-owned rows and
 * refuses conflicting roles or lengths for one URI. Its payload gate verifies
 * exact positive buffer lengths and nonempty image bytes; it does not decode
 * image media.
 */
export type IAutoMovieExternalModelResource =
  IAutoMovieExternalModelResource.IUri &
    (
      | IAutoMovieExternalModelResource.IBuffer
      | IAutoMovieExternalModelResource.IImage
    );

/** The roles a glTF sidecar URI can take. */
export namespace IAutoMovieExternalModelResource {
  /** The sidecar URI every resource row carries, whatever its role. */
  export interface IUri {
    /** URI exactly as the glTF declares it, unresolved and undecoded. */
    uri: string;
  }

  /** The role of a URI that a glTF `buffers` entry declares. */
  export interface IBuffer {
    /** A buffers entry declares this URI and its required extent. */
    kind: "buffer";

    /**
     * Positive safe-integer glTF byteLength; resolved resident bytes must equal
     * this count.
     */
    byteLength: number;
  }

  /** The role of a URI that a glTF `images` entry declares. */
  export interface IImage {
    /** An images entry declares this URI without a byte-length field. */
    kind: "image";

    /**
     * No length is declared for an image; the payload gate still requires
     * nonempty resident bytes.
     */
    byteLength: null;
  }
}
