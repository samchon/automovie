/** What a vehicle carries for its standing passengers. */
export interface IStandingFittings {
  /**
   * How many straps share the overhead rail's length evenly, each half a step
   * from the rail's ends. A loop handle is 0.17 m long unless `build` says
   * otherwise, so leave a step longer than that.
   *
   * @type uint32
   * @minimum 1
   */
  straps: number;

  /** What the straps and the stop button are made to, over the usual ones. */
  build?: Partial<IStandingFittings.IBuild>;

  /** What differs from the usual colors, as `#rrggbb`. */
  colors?: Readonly<Partial<Record<IStandingFittings.Colored, string>>>;
}
export namespace IStandingFittings {
  /**
   * The parts that have a color of their own:
   *
   * - `rail`: the overhead rail and its hangers.
   * - `straps`: their collars, bands and loops.
   * - `housing`, `bezel`, `button`: the box of the stop button, the ring round it
   *   and the button.
   */
  export type Colored =
    | "rail"
    | "straps"
    | "housing"
    | "bezel"
    | "button";

  /** What straps and stop button are made to, metres unless stated. */
  export interface IBuild {
    /** A strap that hangs from the rail. */
    strap: IStrap;

    /** The stop button on its pole. */
    button: IButton;
  }

  /** A collar on the rail, a band and a loop handle. */
  export interface IStrap {
    /** The grip bar's middle below the rail's. */
    drop: number;

    /** Radius of the round bar the loop is bent from. */
    bar: number;

    /** Half the grip bar's length between the loop's corners. */
    half: number;

    /** Height of the loop's shoulders above the grip bar. */
    shoulder: number;

    /** Height of the loop's top above the grip bar. */
    top: number;

    /** Half the length of the loop's top, which the band goes round. */
    crown: number;

    /** The band's thickness across the vehicle and its width along it. */
    band: { width: number; depth: number };

    /** The collar's length along the rail, its wall and its running fit. */
    collar: { length: number; wall: number; fit: number };

    /** Degrees a strap swings to either side of upright. */
    swing: number;
  }

  /** A button that runs in a ring on a housing. */
  export interface IButton {
    /** The housing's height, its width across the pole and its depth. */
    housing: { height: number; width: number; depth: number };

    /** The button's middle below the pole's. */
    below: number;

    /** The ring's outer and inner radius and its height on the housing. */
    bezel: { outer: number; inner: number; height: number };

    /** The cap's radius and how far its two ends stand off the housing. */
    cap: { radius: number; back: number; face: number };

    /** How far the cap goes in; less than its back stands off. */
    press: number;
  }
}
