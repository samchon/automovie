/** Reason an inter-space link was refused at the asked instant (#8813). */
export interface IJoinedLinkRefusal {
  /** Identifier of the refused inter-space link. */
  readonly linkId: string;
  /** Category of physical or directional limit that blocked traversal. */
  readonly kind:
    | "missing-port"
    | "reach"
    | "control"
    | "sill"
    | "width"
    | "height"
    | "gap"
    | "one-way";
  /** Measured value in metres or control units when applicable. */
  readonly measured: number | null;
  /** Allowed limit when applicable. */
  readonly limit: number | null;
  /** Human-readable diagnostic naming the link and measured value. */
  readonly message: string;
}
