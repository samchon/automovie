import type { IArrayReference } from "./IArrayReference";

/** One array of an open archive, before it is unpacked. */
export interface IStoredArray {
  /** Its place in the document, as a JSON Pointer. */
  readonly pointer: string;

  /** Its type and how it is packed. */
  readonly reference: IArrayReference;

  /** Its number of elements. */
  readonly length: number;

  /** Its bytes in the file, which belong to the caller of the reader. */
  readonly bytes: Uint8Array;
}
