/** What a kind of blade is beyond its drawn dimensions, lengths in metres. */
export interface ICreateSwordShapesShape {
  /** Whether the back of the blade is sharpened too. */
  double: boolean;

  /** Whether the weapon is also held point down, in the reverse grip. */
  reverse: boolean;

  /**
   * How far the point lies back toward `-Z` from the line the blade leaves
   * the guard on; zero for a straight blade.
   */
  curve: number;

  /** The blade's greatest thickness at the guard. */
  thickness: number;

  /** The thickness left at a sharp edge and at the very point. */
  edgeThickness: number;

  /** Share of the thickness left at a back that is not sharpened. */
  spine: number;

  /**
   * Where the blade is thickest, as a share of its width from its middle line:
   * 0.5 at the true edge, -0.5 at the back.
   */
  ridge: number;

  /** The hollow along both flats, or none. */
  fuller: null | ICreateSwordShapesShape.IFuller;

  /** Share of the width left where the point begins. */
  narrowing: number;

  /** Share of the thickness left where the point begins. */
  thinning: number;

  /** The point's length as a share of the blade's. */
  pointLength: number;

  /** Share of the width at the point's beginning left halfway along the point. */
  pointFullness: number;

  /** Where the point lies: 0 on the middle line, 1 in line with the back. */
  pointPlace: number;

  /**
   * A bar across the blade, a disc about it or a bowl open toward the pommel
   * that covers the hand.
   */
  guardForm: "cross" | "disc" | "cup";

  /** The guard's span along `Z`, or the diameter of a disc or a cup. */
  guard: number;

  /** The guard's thickness along the blade, which is also a cup's wall. */
  guardHeight: number;

  /** The width along `X` of a guard that is a bar. */
  guardWidth: number;

  /** How far a cup reaches from the blade's shoulder toward the pommel. */
  cupDepth: number;

  /** A bow from the guard before the knuckles to the pommel, or none. */
  bow: null | ICreateSwordShapesShape.IBow;

  /** The grip's diameter, which is its `aperture`. */
  grip: number;

  /** The pommel's radius. */
  pommel: number;

  /** The height of a pommel that is a flat cap; null for a ball. */
  cap: number | null;

  /**
   * The shares of the hilt's mass in the guard, the grip and the pommel, which
   * sum to 1 with the bow's.
   */
  hilt: readonly [guard: number, grip: number, pommel: number];
}
export namespace ICreateSwordShapesShape {
  /** A hollow that runs along both flats of a blade from its shoulder. */
  export interface IFuller {
    /**
     * Where its middle runs, as a share of the blade's width from the middle line:
     * 0.5 at the true edge, -0.5 at the back.
     */
    place: number;

    /** Its width as a share of the blade's. */
    width: number;

    /** Share of half the blade's thickness there that each side takes away, below 1. */
    depth: number;

    /** Share of the blade's length up to which it keeps its whole depth. */
    full: number;

    /** Share of the blade's length at which it has run out, no less than `full`. */
    ends: number;
  }

  /** A knuckle bow. */
  export interface IBow {
    /** How far its middle line stands before the grip's axis. */
    reach: number;

    /** Radius of its bar. */
    radius: number;

    /** Where it turns in to the pommel, as a share of the hilt's length. */
    knee: number;

    /** Its share of the hilt's mass. */
    share: number;
  }
}
