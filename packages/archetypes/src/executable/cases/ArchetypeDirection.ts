import type { ArchetypePoint } from "./ArchetypePoint";

/**
 * A direction in a finished model's space: an axis of the model, an axis of a
 * joint's or site's frame, or the way from one point to another.
 */
export type ArchetypeDirection =
  | "x"
  | "y"
  | "z"
  | ArchetypeDirection.ISite
  | ArchetypeDirection.IBetween;

/** The directions that are read from the model. */
export namespace ArchetypeDirection {
  /** An axis of a joint's or site's frame. */
  export interface ISite {
    /** The joint's or site's id. */
    site: string;

    /** The axis of its frame. */
    axis: "x" | "y" | "z";
  }

  /** From one point toward another. */
  export interface IBetween {
    /** Where it starts. */
    from: ArchetypePoint;

    /** Where it points. */
    to: ArchetypePoint;
  }
}
