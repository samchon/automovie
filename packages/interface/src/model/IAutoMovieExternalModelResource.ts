/**
 * One external URI whose bytes the reader of a model asks for.
 *
 * Data URIs are decoded in place and never listed. A URI that the file declares
 * again with another role or length keeps the first ones. That, bytes that are
 * absent and a length that differs from the declared one are findings of the
 * reading. No image is decoded.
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
    /** A buffers entry declares this URI and its extent. */
    kind: "buffer";

    /**
     * Bytes that the file declares, or those that were found where it declares no
     * valid number.
     *
     * @exclusiveMinimum 0
     */
    byteLength: number;
  }

  /** The role of a URI that a glTF `images` entry declares. */
  export interface IImage {
    /** An images entry declares this URI without a byte-length field. */
    kind: "image";

    /** GlTF declares no length for an image. */
    byteLength: null;
  }
}
