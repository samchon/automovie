/**
 * A figure two people dance around one place on the floor.
 *
 * The couple's frame has its origin halfway between the two, with +Z the way the
 * leader faces and +X to the leader's left. Distances are foot lengths of the leader,
 * angles are degrees and positive to the left. The leader begins with the left foot
 * and the follower with the right one, and both change feet from step to step.
 */
export interface ICoupleFigure {
  /** Beats until the next figure. */
  readonly beats: number;

  /**
   * How the two hold each other.
   *
   * - `closed`: one pair of hands joined to the side and the other two on the partner's back
   *   and shoulder.
   * - `open`: only the joined hands.
   * - `arch`: only the joined hands, raised over the follower's head.
   */
  readonly hold: "closed" | "open" | "arch";

  /** The footfalls in order. A foot that is already there is lifted and set down in place. */
  readonly steps: readonly ICoupleFigure.IStep[];

  /** Where the couple's frame is afterwards. The last step brings each dancer there. */
  readonly end: ICoupleFigure.IFrame;
}

/** The parts of an {@link ICoupleFigure}. */
export namespace ICoupleFigure {
  /** Where the couple's frame has moved to from where the figure began. */
  export interface IFrame {
    /** Degrees the couple turned before it moved, so that `aside` and `ahead` run along the turned frame; none when absent. */
    readonly way?: number;

    /** To the leader's left. */
    readonly aside?: number;

    /** The way the leader faced. */
    readonly ahead?: number;

    /** Degrees the couple has turned about its middle. */
    readonly turn?: number;
  }

  /** Where one dancer is: in the couple's frame, on the own side of its middle. */
  export interface IPlace extends IFrame {
    /** The distance from the middle as a multiple of the usual one, below 0 past the middle; 1 when absent. */
    readonly apart?: number;

    /** Degrees the dancer has turned away from facing the partner's side. */
    readonly spin?: number;
  }

  /** One footfall of each dancer. */
  export interface IStep {
    /** Beats after the first beat of the figure. */
    readonly at: number;
    readonly lead: IPlace;

    /** The leader's place in the couple's frame when absent, so that the two move as one. */
    readonly follow?: IPlace;

    /** The dancer who goes ahead here and lands on the heel. */
    readonly heel?: "lead" | "follow";
  }
}
