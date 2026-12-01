/*
 * The labels and geometry records used by the sword prop catalogue.
 */
export namespace createSwordShapes {
  /*
   * The kinds of blade.
   */
  export type Kind =
    | "longsword"
    | "armingSword"
    | "sabre"
    | "katana"
    | "rapier"
    | "dagger"
    | "knife";

  /** What a kind of blade is beyond its drawn dimensions. */
  export interface IShape {
    /** How many hands the grip takes. */
    hands: 1 | 2;

    /** Whether the back of the blade is sharpened too. */
    double: boolean;

    /** Whether the weapon is also held point down, in the reverse grip. */
    reverse: boolean;

    /**
     * How far the point lies back toward `-Z` from the line the blade leaves
     * the guard on, metres; zero for a straight blade.
     */
    curve: number;

    /** The guard's span along `Z`, or a disc guard's diameter, metres. */
    guard: number;

    /** Whether the guard is a disc about the blade, as a katana's tsuba. */
    disc: boolean;

    /** The pommel's radius, metres. */
    pommel: number;

    /**
     * The shares of the hilt's mass in the guard, the grip and the pommel,
     * summing to 1.
     */
    hilt: readonly [number, number, number];
  }
}
