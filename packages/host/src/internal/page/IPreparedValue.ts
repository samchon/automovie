/** A prepared value as the host stores it. */
export interface IPreparedValue {
  /** Address of the object, which tells it from a moved or foreign one. */
  readonly address: string;

  /** Lines that its preparation printed. A later process prints them again. */
  readonly lines: readonly string[];

  /** Encoded value. */
  readonly payload: Uint8Array;
}
