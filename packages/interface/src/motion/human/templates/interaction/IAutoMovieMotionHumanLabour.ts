/** The parameter values the presets of the Labour behaviour fix. */
export namespace IAutoMovieMotionHumanLabour {
  /** The haul: both hands carry a heavy load at the slow walk. */
  export interface IHaulPreset {
    /** The carry's grip: both hands. */
    kind: "twoHands";

    /** The carry's pace: the slow walk, about 0.82 m/s. */
    pace: "slow";

    /** The load as a share of the body mass: 0.25, the most a carry accepts. */
    load: number;
  }

  /** The hammer: nails driven by a hammer swung a fixed number of times. */
  export interface IHammerPreset {
    /** The tool: a hammer. */
    tool: "hammer";

    /** The strokes the hammer is swung: 4, which at 2 Hz take 2 s. */
    count: number;
  }

  /** The scrub: a surface wiped by a number of passes of the cloth. */
  export interface IScrubPreset {
    /** The passes of the cloth: 6. */
    count: number;
  }
}
