import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareToiletPart } from "../../internal/templates/toilet/declareToiletPart";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";

/** A close-coupled toilet against a wall, whose lid and seat ring turn up. */
export namespace AutoMovieArchetypeToilet {
  /** The affordance ids. The toilet stands against the wall at `Z = 0` and faces `+Z`. */
  export type Affordance = "lid" | "ring" | "seat" | "flush" | "flushGrip";

  /** The flush lever, metres and degrees. */
  export interface IFlush {
    /** Its pivot from the tank's side and under the tank's top. */
    aside: number;
    below: number;

    /** How far the lever stands out from the tank's front. */
    stand: number;

    /** From its pivot to its free end, and its thickness. */
    length: number;
    thick: number;

    /** How far it goes down, degrees. */
    turn: number;
  }

  /** The flush lever of a toilet whose author states none. */
  export const FLUSH: Readonly<IFlush> = {
    aside: 0.05,
    below: 0.06,
    stand: 0.025,
    length: 0.075,
    thick: 0.014,
    turn: 25,
  };

  /** The dimensions of the published toilet, which only a specimen states. */
  export type Published =
    | "length"
    | "seat"
    | "seatDepth"
    | "tankDepth"
    | "tankTop"
    | "tankWidth"
    | "wallGap";

  /** The dimensions no sheet gives, which the author always states. */
  export type Authored =
    | "floorDepth"
    | "floorWidth"
    | "footDepth"
    | "footWidth"
    | "lid"
    | "mass"
    | "openingDepth"
    | "openingWidth"
    | "ring"
    | "wellDepth"
    | "width";

  /** The dimensions, metres and kilograms. */
  export type Dimension = Published | Authored;

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m",
    seat: "m",
    seatDepth: "m",
    tankDepth: "m",
    tankTop: "m",
    tankWidth: "m",
    wallGap: "m",
    floorDepth: "m",
    floorWidth: "m",
    footDepth: "m",
    footWidth: "m",
    lid: "m",
    mass: "kg",
    openingDepth: "m",
    openingWidth: "m",
    ring: "m",
    wellDepth: "m",
    width: "m",
  };

  const HIGHLINE_SOURCE = {
    type: "web" as const,
    title: "Kohler Highline K-3999 specification sheet",
    address: "https://techcomm.kohler.com/techcomm/pdf/K-3999_spec_US-CA_Kohler_en.pdf" as const,
    reads: "bowl front 29-3/4 in (756 mm) from the finished wall, tank 3/4 in (19 mm) off it, 8-5/8 in (219 mm) deep and 18-1/8 in (460 mm) wide with its top 31-1/4 in (794 mm) high, seat holes 16-5/8 in (422 mm) behind the bowl's front",
  } as const;

  /** The published figures and ranges of a close-coupled toilet. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = {
    seat: AutoMovieArchetypeDraw.band("m", 0.43, 0.485, {
      type: "web" as const,
      title: "2010 ADA Standards",
      address: "https://www.access-board.gov/ada/" as const,
      reads: "604.4, the seat 17 to 19 in (430 to 485 mm) above the floor",
    }),
    length: AutoMovieArchetypeDraw.value("m", 0.756, HIGHLINE_SOURCE),
    seatDepth: AutoMovieArchetypeDraw.value("m", 0.422, HIGHLINE_SOURCE),
    wallGap: AutoMovieArchetypeDraw.value("m", 0.019, HIGHLINE_SOURCE),
    tankWidth: AutoMovieArchetypeDraw.value("m", 0.46, HIGHLINE_SOURCE),
    tankDepth: AutoMovieArchetypeDraw.value("m", 0.219, HIGHLINE_SOURCE),
    tankTop: AutoMovieArchetypeDraw.value("m", 0.794, HIGHLINE_SOURCE),
  };

  /** What has a color of its own. */
  export type Colored = "body" | "ring" | "lid" | "flush";

  /** The authored colors where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: "#eef0ee",
    ring: "#eef0ee",
    lid: "#eef0ee",
    flush: "#c9ccd1",
  };

  /** Reference installation measurements in metres and kilograms. */
  export const REFERENCE = {
    width: 0.37,
    mass: 38,
    ring: 0.025,
    lid: 0.02,
    openingWidth: 0.22,
    openingDepth: 0.29,
    wellDepth: 0.2,
    floorWidth: 0.12,
    floorDepth: 0.16,
    footWidth: 0.24,
    footDepth: 0.34,
  } as const;

  /** What a toilet part is made to: any size over {@link REFERENCE} and {@link BANDS}. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          Exclude<Dimension, "mass">,
          IAutoMovieModelDeclaration.IBind<number, string>
        >
      >
    > {
    /** Its mass, kilograms. */
    readonly mass?: number;

    /** Whether sizes come from published standards or a specimen's own measurements. */
    readonly source?: "published" | "specimen";

    /** How far the lid and the ring turn up, degrees; 90, upright, when absent. */
    readonly open?: number;

    /** What differs from {@link FLUSH}. */
    readonly flush?: Readonly<Partial<IFlush>>;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a toilet as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Its `base` port is on the floor in the middle of its back edge.
   *
   * The `lid` counts from shut on the ring, 0, up to `open`, where it stands at rest.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareToiletPart(BANDS, params);
  }
}
