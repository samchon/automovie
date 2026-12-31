/**
 * Ordered unread public controls, unread active sizes and unreached non-passive joints
 * collected in one traversal over an authored part-model tree.
 */
export interface IAutoMovieGeometryUnreadNames {
  /** Unread controls, unread active sizes and unreached non-passive joints in declaration order. */
  readonly items: readonly IAutoMovieGeometryUnreadNames.IItem[];
}

export namespace IAutoMovieGeometryUnreadNames {
  /** Category of an unread or unreached declaration. */
  export type Kind = "control" | "size" | "joint";

  /** One unread public control, unread active size or unreached non-passive joint. */
  export interface IItem {
    /** Category of the declaration. */
    readonly kind: Kind;

    /** Declared name of the control, size or joint. */
    readonly name: string;

    /** Declaration path from `"root"` where the unread name or unreached joint is authored. */
    readonly segments: readonly (string | number)[];
  }
}
