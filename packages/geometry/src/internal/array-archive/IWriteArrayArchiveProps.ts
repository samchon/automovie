import type { IArrayForm } from "./IArrayForm";

/** What becomes one file, and how. */
export interface IWriteArrayArchiveProps {
  /**
   * A tree of plain objects, lists, texts, numbers, truth values, `null` and typed
   * arrays. A member that is `undefined` is left out, and in a list it becomes
   * `null`.
   */
  readonly document: unknown;

  /**
   * Texts that a reader compares before it opens the document, such as a version.
   * The name `document` is taken. Absent, there are none.
   */
  readonly metadata?: Readonly<Record<string, string>>;

  /** Known forms of arrays of the document. Any other array has none. */
  readonly forms?: ReadonlyMap<ArrayBufferView, IArrayForm>;

  /** Bytes that the file may have. */
  readonly maximumBytes: number;

  /** Raw DEFLATE (RFC 1951). Absent, every array is stored unpacked. */
  readonly deflate?: (bytes: Uint8Array) => Uint8Array;

  /** SHA-256 as 32 bytes, such as a faster one of the host. Absent, the engine's own. */
  readonly digest?: (bytes: Uint8Array) => Uint8Array;
}
