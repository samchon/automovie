/**
 * What cloth and cord are made of. A case names the matter, and `softThing` gives it a size.
 *
 * All values are chosen for the usual make of each one. None is measured.
 */
export namespace softMatter {
  /** What a surface of the matter and its movement share. */
  interface IMatter {
    /** Coefficient of dry friction. */
    readonly friction: number;

    /** Share of a speed that it loses in a second by itself. */
    readonly damping: number;
  }

  /** A woven or knitted sheet, or one of leather. */
  export interface ICloth extends IMatter {
    /** Kilograms per square metre. */
    readonly density: number;

    /** Kilograms per cubic metre with the air in it, from which its thickness follows. */
    readonly bulk: number;

    /** Resistance to bending, newton metres. */
    readonly bend: number;

    /** Newtons per metre of width for each unit of strain. `null`, its threads keep their length. */
    readonly stretch: number | null;
  }

  /** A cord with its whole cross section. */
  export interface ICord extends IMatter {
    /** Metres. */
    readonly radius: number;

    /** Kilograms per metre. */
    readonly density: number;

    /** Resistance of the whole cord to bending, newton square metres. */
    readonly bend: number;
  }

  /** The cloths by their names. */
  export const CLOTHS = {
    /** Cotton with loops on both faces, as a towel. */
    terry: { density: 0.45, bulk: 200, bend: 3.5e-5, stretch: null, friction: 0.6, damping: 0.6 },

    /** Plain linen, as a sheet or a cloth to iron. */
    linen: { density: 0.14, bulk: 400, bend: 1.1e-5, stretch: null, friction: 0.5, damping: 0.5 },

    /** Raised wool, as a blanket or a cover of a bed. */
    blanket: { density: 0.4, bulk: 200, bend: 3.1e-5, stretch: null, friction: 0.5, damping: 0.7 },

    /** Open cotton gauze, as a bandage. */
    gauze: { density: 0.1, bulk: 200, bend: 5e-6, stretch: null, friction: 0.5, damping: 0.6 },

    /** Woven polyester, as a flag. */
    bunting: { density: 0.11, bulk: 500, bend: 8.6e-6, stretch: null, friction: 0.3, damping: 0.4 },

    /** Thin nylon with a grid of thicker threads, as a canopy. */
    ripstop: { density: 0.04, bulk: 600, bend: 3e-6, stretch: null, friction: 0.3, damping: 0.4 },

    /** Knitted wool, as a sock. */
    knit: { density: 0.3, bulk: 300, bend: 2e-5, stretch: 60, friction: 0.5, damping: 0.7 },

    /** Cowhide, as a belt. */
    leather: { density: 1.3, bulk: 900, bend: 0.002, stretch: null, friction: 0.4, damping: 0.8 },

    /** The polypropylene bed of a trampoline with the give of its springs. */
    springBed: { density: 0.6, bulk: 600, bend: 4.7e-5, stretch: 8e4, friction: 0.5, damping: 0.3 },
  } as const satisfies Record<string, ICloth>;

  /** The cords by their names. */
  export const CORDS = {
    /** A laid fibre rope of 16 mm. */
    rope: { radius: 0.008, density: 0.05, bend: 3.9e-6, friction: 0.5, damping: 0.6 },

    /** A thicker rope of 20 mm for several hands. */
    hawser: { radius: 0.01, density: 0.25, bend: 1e-5, friction: 0.5, damping: 0.6 },

    /** The line that draws a rider behind a car. */
    towRope: { radius: 0.006, density: 0.08, bend: 2e-5, friction: 0.4, damping: 0.5 },

    /** The lead of a dog. */
    lead: { radius: 0.005, density: 0.06, bend: 4.7e-6, friction: 0.4, damping: 0.6 },

    /** The band of a seat belt, as a cord of the same weight. */
    seatWebbing: { radius: 0.006, density: 0.06, bend: 2e-4, friction: 0.3, damping: 0.6 },

    /** A line of a canopy. */
    canopyLine: { radius: 0.002, density: 0.005, bend: 1e-5, friction: 0.3, damping: 0.4 },

    /** A fishing line of one nylon thread. */
    monofilament: { radius: 0.00015, density: 0.0001, bend: 1e-7, friction: 0.2, damping: 0.3 },

    /** The lace of a shoe. */
    lace: { radius: 0.002, density: 0.004, bend: 3.1e-7, friction: 0.5, damping: 0.6 },

    /** Thread to sew with. */
    thread: { radius: 0.0003, density: 0.0002, bend: 1e-9, friction: 0.4, damping: 0.5 },

    /** Wool to knit with. */
    yarn: { radius: 0.0015, density: 0.0005, bend: 1e-7, friction: 0.5, damping: 0.7 },
  } as const satisfies Record<string, ICord>;

  export type Cloth = keyof typeof CLOTHS;
  export type Cord = keyof typeof CORDS;
}
