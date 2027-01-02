/** Reason a link or joined route was refused at the asked instant (#8813). */
export interface IJoinedLinkRefusal {
  /** Identifier of the refused link, empty for a route length overflow. */
  readonly linkId: string;
  /** Limit that blocked traversal or representation of the total length. */
  readonly kind:
    | "length"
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
  /** Diagnostic naming the link or route endpoints. */
  readonly message: string;
}
