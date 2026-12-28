import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../internal/detail-forms/dressModel";
import { BUGLE_BUILD } from "../../internal/instrument-construction/BUGLE_BUILD";
import { BUGLE_COLORS } from "../../internal/instrument-construction/BUGLE_COLORS";
import { INSTRUMENT_BUILD_UNITS } from "../../internal/instrument-construction/INSTRUMENT_BUILD_UNITS";
import type { InstrumentDimension } from "../../internal/instrument-construction/InstrumentDimension";
import { createBugleArchetype } from "../../internal/instrument-construction/createBugleArchetype";
import { drawBugle } from "../../internal/instrument-construction/drawBugle";
import { declareBuglePart } from "../../internal/wind-forms/declareBuglePart";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares a bugle of one coiled tube with a flared bell. */
export namespace AutoMovieArchetypeBugle {
  /**
   * A bugle with a hand grip and lip socket.
   *
   * One tube runs from the mouthpiece forward, back beside itself and forward
   * again into a flared, open bell. The bugle lies on its side with the bell
   * toward +X. The mouthpiece is the socket a wind performance meets.
   *
   * @param params The source location, construction sizes and measured overrides.
   * @param seed The compiler seed for unresolved measured dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeBugle.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBugle.Affordance,
    InstrumentDimension
  > {
    const { detail, ...own } = params;
    const model = createBugleArchetype(own, seed);
    return dressModel(model, detail, [], () => drawBugle(model, own));
  }

  /**
   * A bugle as a composable part, at the sizes of {@link REFERENCE} where the author states no
   * other.
   *
   * It lies as {@link create} lays it, and its places have the names of {@link Affordance}. `bell`
   * beside them is the open bell that the sound leaves by, its `+Y` toward `+X`. The reference mass
   * holds for the reference sizes, and any other bugle weighs by its brass unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBuglePart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<"bell" | "flare" | "length" | "tube", PartMeasure>>> {
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole bugle, kilograms. */
    readonly kg?: number;
  }

  /**
   * The dimensions the compiler resolves, in metres unless the draw
   * records kilograms: `bell` is the bell's diameter and `length` the bugle's
   * from the mouthpiece's rim to the bell's.
   */
  export type Dimension = "bell" | "length" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    INSTRUMENT_BUILD_UNITS;

  /**
   * The affordance ids. The bugle lies flat with its straight runs of tube
   * along `X`, the bell's run on `-Z` and the mouthpiece's run on `+Z`:
   *
   * - `grip`: the middle of the mouthpiece's run, where one hand holds the bugle
   *   in a power grip round the tube. Its `+Y` points up and its `+X` along the
   *   run; any turn about the tube is the same grasp.
   * - `mouthpiece`: the mouthpiece's rim at that run's `-X` end, a socket the
   *   player's lips meet, its `+Y` pointing back out along `-X`.
   */
  export type Affordance = "grip" | "mouthpiece";

  /**
   * Authored sizes in metres and mass in kilograms: `tube` is the tube's
   * outside diameter and `flare` the bell's length.
   */
  export type IParams = Record<Dimension, number> & AutoMovieArchetypeDetail.IOptions & {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    tube: number;
    flare: number;

    /** The build; each part left out is {@link BUILD}'s. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /** What has a color of its own: the `tube` with its bell and the `mouthpiece`. */
  export type Colored = "tube" | "mouthpiece";

  /** The color of each where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = BUGLE_COLORS;

  /** The build of a bugle. */
  export interface IBuild {
    /** Bore of the tube, of its diameter. */
    bore: number;

    /**
     * Distance between the bell's run and the run folded back beside it, of the
     * bell's diameter.
     */
    fold: number;

    /** Rows of the bell between the tube and the rim. */
    bell: readonly IBellRow[];

    /** The mouthpiece, in tube diameters. */
    mouthpiece: IMouthpiece;
  }

  /** One row of the bell. */
  export interface IBellRow {
    /** Its place along the bell, from 0 at the tube to 1 at the rim. */
    along: number;

    /** How far it has opened, from 0 at the tube to 1 at the rim. */
    open: number;
  }

  /** The mouthpiece, in tube diameters. */
  export interface IMouthpiece {
    /** Its length. */
    length: number;

    /** Outside diameter of its shank where it meets the tube. */
    shank: number;

    /** Where its throat is narrowest, of its length from the tube. */
    narrows: number;

    /** Outside diameter there. */
    throat: number;

    /** Bore from there to the cup. */
    bore: number;

    /** Where its cup begins, of its length from the tube. */
    opens: number;

    /** Outside diameter of the cup's back there. */
    back: number;

    /** Diameter of its rim. */
    wide: number;

    /** Diameter of its cup at the rim. */
    cup: number;
  }

  /** The build of a bugle whose author states none; the sizes are estimates. */
  export const BUILD: IBuild = BUGLE_BUILD;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    length: 0.381,
    bell: 0.126,
    mass: 0.68,
    tube: 0.013,
    flare: 0.06,
  } as const;
}
