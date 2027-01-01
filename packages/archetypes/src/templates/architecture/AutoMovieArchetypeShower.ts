import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareShowerPart } from "../../internal/templates/shower/declareShowerPart";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeMixer } from "./AutoMovieArchetypeMixer";

/** A shower stall with a low threshold, a wall seat, a valve and a shower head. */
export namespace AutoMovieArchetypeShower {
  /**
   * The affordance ids. The stall's back wall stands at `Z = 0`, and its open front faces `+Z`.
   */
  export type Affordance =
    | "control"
    | "entry"
    | "seat"
    | "spray"
    | "threshold"
    | "top";

  /** The dimensions the accessibility standard gives a range or a size. */
  export type Published = "control" | "interior" | "seat" | "seatDepth";

  /** The dimensions the author always states. */
  export type Authored =
    | "armRadius"
    | "drainRadius"
    | "drainRise"
    | "headRadius"
    | "headThickness"
    | "mass"
    | "seatGap"
    | "seatThickness"
    | "sprayHeight"
    | "sprayReach"
    | "threshold"
    | "valveProjection"
    | "valveRadius"
    | "wall"
    | "wallHeight";

  /** The dimensions, metres, degrees and kilograms. */
  export type Dimension = Published | Authored | "valveTurn";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    interior: "m",
    wall: "m",
    wallHeight: "m",
    threshold: "m",
    seat: "m",
    seatDepth: "m",
    seatThickness: "m",
    seatGap: "m",
    control: "m",
    valveRadius: "m",
    valveProjection: "m",
    valveTurn: "degrees",
    sprayHeight: "m",
    sprayReach: "m",
    headRadius: "m",
    headThickness: "m",
    armRadius: "m",
    drainRadius: "m",
    drainRise: "m",
    mass: "kg",
  };

  /** The published figures and ranges of a transfer shower. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = {
    interior: AutoMovieArchetypeDraw.value("m", 0.915, {
      type: "web" as const,
      title: "2010 ADA Standards",
      address: "https://www.access-board.gov/ada/" as const,
      reads: "608.2.1, a transfer shower 36 x 36 in (915 x 915 mm) inside",
    }),
    seat: AutoMovieArchetypeDraw.band("m", 0.43, 0.485, {
      type: "web" as const,
      title: "2010 ADA Standards",
      address: "https://www.access-board.gov/ada/" as const,
      reads: "610.3, a shower seat's top 17 to 19 in (430 to 485 mm) above the floor",
    }),
    seatDepth: AutoMovieArchetypeDraw.band("m", 0.38, 0.405, {
      type: "web" as const,
      title: "2010 ADA Standards",
      address: "https://www.access-board.gov/ada/" as const,
      reads: "610.3.1, the seat's front edge 15 to 16 in (380 to 405 mm) from the seat wall",
    }),
    control: AutoMovieArchetypeDraw.band("m", 0.965, 1.22, {
      type: "web" as const,
      title: "2010 ADA Standards",
      address: "https://www.access-board.gov/ada/" as const,
      reads: "608.5.1, a transfer shower's controls 38 to 48 in (965 to 1220 mm) above the shower floor",
    }),
  };

  /** What has a color of its own. */
  export type Colored = "body" | "fittings" | "seat";

  /** The authored colors where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: "#eef0ee",
    fittings: "#c9ccd1",
    seat: "#d8d4cc",
  };

  /** How the head is pierced. */
  export interface IBuild {
    /**
     * How many holes let the water out, at equal turns on a ring.
     *
     * @type uint32
     * @minimum 1
     */
    threads: number;

    /** Radius of that ring, of the head's. */
    ring: number;
  }

  /** The holes of a head whose author states none. */
  export const BUILD: Readonly<IBuild> = {
    threads: 12,
    ring: 0.7,
  };

  /** Reference installation measurements in metres and kilograms. */
  export const REFERENCE = {
    threshold: 0.013,
    wallHeight: 2,
    wall: 0.05,
    seatThickness: 0.03,
    seatGap: 0.075,
    mass: 85,
    valveRadius: 0.03,
    valveProjection: 0.04,
    sprayHeight: 1.9,
    sprayReach: 0.15,
    headRadius: 0.06,
    headThickness: 0.03,
    armRadius: 0.01,
    drainRadius: 0.05,
    drainRise: 0.002,
  } as const;

  /** What a shower part is made to: any size over {@link REFERENCE} and {@link BANDS}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Its mass, kilograms. */
    readonly mass?: number;

    /** Whether sizes come from published standards or a specimen's own measurements. */
    readonly source?: "published" | "specimen";

    /** The water of all holes together. Absent, nothing pours and there is no `pouring`. */
    readonly stream?: AutoMovieArchetypeMixer.IStream;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a shower as a part whose controls, ports and sites carry the names of
   * {@link Affordance}, with the site `controlFace` on the valve. Its `base` port is on the floor
   * in the middle of its back edge.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareShowerPart(BANDS, params);
  }
}
