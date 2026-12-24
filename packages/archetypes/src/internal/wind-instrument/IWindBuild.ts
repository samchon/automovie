/** What each kind of wind instrument is built to beside its dimensions. */
export interface IWindBuild {
  flute: IWindBuild.IFlute;
  saxophone: IWindBuild.ISaxophone;
  trumpet: IWindBuild.ITrumpet;
}
export namespace IWindBuild {
  /** One key hung beside its tone hole, in shares of the key's diameter. */
  export interface IKey {
    /** The pad's middle from the rod's axis. */
    reach: number;

    /** The sleeve on the rod: its width and its length. */
    sleeve: { width: number; length: number };

    /** The rod's width, which is the sleeve's bore. */
    rod: number;

    /** The tone hole's rim: its width and its opening. */
    hole: { width: number; bore: number };

    /** The width of the finger's contact on the pad. */
    contact: number;
  }

  /** A station of a flare between its narrow end and its rim. */
  export interface IFlare {
    /** Its place, as a share of the bell's length. */
    along: number;

    /** How far the bell has opened there, 0 at the narrow end and 1 at the rim. */
    open: number;
  }

  /** The three fingers' keys of each hand, each by its place. */
  export type Hands = Readonly<
    Record<
      "leftKey1" | "leftKey2" | "leftKey3" | "rightKey1" | "rightKey2" | "rightKey3",
      number
    >
  >;

  /** A flute. */
  export interface IFlute {
    /** The tube's bore, as a share of its diameter. */
    bore: number;

    /**
     * The rings over the tube's joints, on which it lies: their width as a share
     * of the tube's diameter, their length and their middles as shares of its
     * length, from its middle toward the player's left.
     */
    ring: { width: number; length: number; head: number; foot: number; crown: number };

    /**
     * The lip plate: its middle as a share of the length, its width and height as
     * shares of the diameter, and the blowing hole's width and depth likewise.
     */
    lip: { at: number; width: number; height: number; hole: number; depth: number };

    /** Each key's middle, as a share of the length from the flute's middle. */
    keys: Hands &
      Readonly<
        Record<
          | "leftLittleKey1"
          | "rightTrillKey1"
          | "rightTrillKey2"
          | "rightLittleKey1"
          | "rightLittleKey2"
          | "rightLittleKey3",
          number
        >
      >;

    /**
     * The left thumb's key on the player's side: its middle and both ends of its
     * rod as shares of the length, and its width as a share of the other keys'.
     */
    thumb: { at: number; width: number; rod: readonly [number, number] };

    /** How a key hangs. */
    key: IKey;

    /**
     * The pad's thickness, the tone hole's depth and its rim over the tube, as
     * shares of the tube's diameter.
     */
    pad: { thickness: number; depth: number; rim: number };

    /** Both ends of each hand's rod, as shares of the length. */
    rods: { left: readonly [number, number]; right: readonly [number, number] };

    /**
     * The rods over the tube, and the feet of their posts above and beside its
     * axis, as shares of the tube's diameter.
     */
    posts: { over: number; up: number; beside: number };

    tubeColor: string;
    keyColor: string;

    /** The dark of the blowing hole. */
    holeColor: string;
  }

  /** A saxophone. */
  export interface ISaxophone {
    /** The body's and the neck's bore, as a share of the diameter. */
    bore: number;

    /** The bell between its foot, as wide as the body's, and its rim. */
    bell: readonly IFlare[];

    /** The brace from the body to the bell: its middle by the bell's length, its width by the neck's. */
    brace: { at: number; width: number };

    /**
     * The neck: the radius of its bend as a share of its length; the collar's
     * width and length and how far it covers the body, as shares of its diameter.
     */
    neck: {
      bend: number;
      collar: { width: number; length: number; over: number };
    };

    /**
     * The mouthpiece: its length and where it begins to narrow, as shares of the
     * neck's length; its widths there and at the tip, of the neck's diameter.
     */
    mouthpiece: { length: number; shoulder: number; width: number; tip: number };

    /**
     * The strap's ring behind the body: its place on the body's length, its
     * radius and its wire's as shares of the neck's diameter.
     */
    strap: { at: number; radius: number; wire: number };

    /** Each key's middle, as a share of the body's length from below. */
    keys: Hands;

    /** The middles of the keys round the body's sides and back, likewise. */
    sideKeys: Readonly<
      Record<
        | "leftThumbKey"
        | "leftPalmKey1"
        | "leftPalmKey2"
        | "leftPalmKey3"
        | "rightSideKey1"
        | "rightSideKey2"
        | "rightSideKey3"
        | "leftLittleKey1"
        | "leftLittleKey2"
        | "leftLittleKey3"
        | "leftLittleKey4"
        | "rightLittleKey1"
        | "rightLittleKey2",
        number
      >
    >;

    /** The lower and the upper post of each such row's rod, likewise. */
    sidePosts: Readonly<
      Record<
        "leftThumb" | "leftPalm" | "rightSide" | "leftLittle" | "rightLittle",
        readonly [number, number]
      >
    >;

    /** How a key hangs. */
    key: IKey;

    /**
     * The pad's thickness, the tone hole's depth, the rod out of the body's wall
     * and the rod's height over the hole's rim, as shares of the key's diameter.
     */
    pad: { thickness: number; depth: number; out: number; drop: number };

    /**
     * The posts of the keys' rod: their places by the body's length, the first below
     * every key and the last above, and their width by the key's.
     */
    posts: { at: readonly [number, number, number]; width: number };

    bodyColor: string;
    bellColor: string;
    keyColor: string;
    mouthpieceColor: string;
  }

  /** A trumpet. Shares are of the tube's diameter where nothing else is said. */
  export interface ITrumpet {
    /** The tube's bore. */
    bore: number;

    /** The radius of the three bends. */
    bend: number;

    /** The tuning slide's bend behind the bell's rim, as a share of the bell's length. */
    slide: number;

    /** How far that bend draws out. */
    draw: number;

    /** The rear bend behind the middle, as a share of the trumpet's length. */
    rear: number;

    /** The bell between its foot, as wide as the tube, and its rim. */
    bell: readonly IFlare[];

    /**
     * The mouthpiece: its length, its shank's width at the pipe and at its
     * narrowest, the widths of the cup's back and rim, and the cup's opening. It is
     * narrowest at `narrows` and its cup begins at `opens`, shares of its length
     * from the pipe.
     */
    mouthpiece: {
      length: number;
      narrows: number;
      opens: number;
      shank: number;
      throat: number;
      back: number;
      rim: number;
      cup: number;
    };

    /**
     * The hook on the lead pipe: its radius, its wire's, how much of a circle it
     * is in degrees, its middle over the pipe, and ahead of the middle valve in
     * spaces between valves.
     */
    hook: { radius: number; wire: number; arc: number; above: number; ahead: number };

    /**
     * Each valve, in shares of its casing's diameter: the casing's bore, the
     * caps' width and length, the hole for the stem, the piston's and the stem's
     * width, and the button's width and height.
     */
    valve: {
      bore: number;
      cap: { width: number; length: number; bore: number };
      piston: number;
      stem: number;
      button: { width: number; height: number };
    };

    /** The tubes, the casings and the caps. */
    bodyColor: string;
    bellColor: string;
    mouthpieceColor: string;

    /** The pistons and their stems. */
    pistonColor: string;
    buttonColor: string;
  }
}
