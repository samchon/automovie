/** How one glTF component type is stored. */
export interface IAccessorComponent {
  /** Bytes of one component. */
  bytes: number;

  /**
   * The integer a normalized accessor divides by, or `null` for a type that
   * cannot be normalized.
   */
  maximum: number | null;

  /** Reads the stored little-endian number at a byte offset. */
  read: (view: DataView, at: number) => number;
}
