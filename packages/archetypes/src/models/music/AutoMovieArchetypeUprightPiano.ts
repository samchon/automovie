import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { INSTRUMENT_BUILD_UNITS } from "../../internal/instrument-construction/INSTRUMENT_BUILD_UNITS";
import type { InstrumentDimension } from "../../internal/instrument-construction/InstrumentDimension";
import { createUprightPianoArchetype } from "../../internal/instrument-construction/createUprightPianoArchetype";
import { UPRIGHT_PIANO_BUILD } from "../../internal/keyboard-mechanisms/UPRIGHT_PIANO_BUILD";
import { UPRIGHT_PIANO_COLORS } from "../../internal/keyboard-mechanisms/UPRIGHT_PIANO_COLORS";
import { declareUprightPianoPart } from "../../internal/keyboard-mechanisms/declareUprightPianoPart";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares an upright piano whose keys, pedals and lids move. */
export namespace AutoMovieArchetypeUprightPiano {
  /**
   * An upright piano with articulating keys, fallboard, lid and pedals.
   *
   * The piano stands with its back at Z = 0, its keyboard toward +Z and the
   * bass keys at -X. A foot presses damperPedal and each key has its own
   * travel. The case is hollow, and its lid opens on top. The action, the
   * strings and the keys' levers behind the panels are not made.
   *
   * @param params The source location, construction sizes and measured overrides.
   * @param seed The compiler seed for unresolved measured dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeUprightPiano.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeUprightPiano.Affordance,
    InstrumentDimension
  > {
    return createUprightPianoArchetype(params, seed);
  }

  /**
   * An upright piano as a composable part, at the sizes of {@link REFERENCE} where the author
   * states no other.
   *
   * Every key, both lids and every pedal is a control of its own, by the names of
   * {@link Affordance}. `lidGrip` and `topLidGrip` are the free edges by which a hand moves the
   * lids. The reference mass holds at the reference sizes, and any other piano weighs by its
   * matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareUprightPianoPart(params, REFERENCE, BUILD);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE} and {@link BUILD}, in metres and degrees. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<keyof typeof REFERENCE, "mass" | "pedal">, PartMeasure>>
    > {
    readonly pedal?: Readonly<Partial<Record<keyof IPedal, PartMeasure>>>;
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole piano, kilograms. */
    readonly kg?: number;
  }

  /** How an upright piano is built that states nothing else. */
  export const BUILD: Readonly<IBuild> = UPRIGHT_PIANO_BUILD;

  /**
   * What of an upright piano has a color of its own:
   *
   * - `case`: the case, the cheeks, the key bed and the fallboard.
   * - `pedal`: the pedals.
   * - `white`: the white keys.
   * - `black`: the black keys.
   */
  export type Colored = "case" | "pedal" | "white" | "black";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = UPRIGHT_PIANO_COLORS;

  /**
   * The dimensions the compiler resolves, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "blackLength"
    | "blackRise"
    | "depth"
    | "dip"
    | "height"
    | "keyHeight"
    | "keyLength"
    | "keys"
    | "mass"
    | "octave"
    | "width";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    INSTRUMENT_BUILD_UNITS;

  /**
   * The affordance ids. The keyboard faces `+Z`, and a player facing it along
   * `-Z` has the bass at the left, on `-X`:
   *
   * - `key1` to `key88`, or to as many as `build.keys` states: each key, numbered
   *   from the lowest, a button framed unrotated on its top with `+Y` up. A press
   *   moves the key's part down by the drawn `dip`. A white key's site lies at the
   *   middle of the run in front of the black keys. A black key's sits higher, on
   *   its raised top, and nearer the case, at the middle of its shorter run.
   * - `keybed`: the plane of the white keys' tops at the keys' middle, an
   *   unrotated surface frame with `+Y` up, the white keys wide along `X`
   *   and the key length deep along `Z`, where the player's hands rest.
   * - `lid`: the fallboard's hinge on the case's front just above the keys' back
   *   ends, its `+Y` axis along `X`. The fallboard stands upright at rest, and
   *   a travel of `build.fall`, 90 degrees unless stated, lays it flat over the
   *   keys.
   * - `topLid`: the hinge of the case's lid along its top back edge, its `+Y` axis
   *   along `-X`. The lid lies shut at rest, and `build.open` opens it.
   * - `damperPedalHinge`: the damper pedal's hinge at the case's front, offset
   *   by `pedal.right` along `+X` and `pedal.restHeight` above the floor, its
   *   `+Y` axis along `X`, turning through `pedal.travel` degrees.
   * - `damperPedal`: the pedal's plate, projecting `pedal.projection` in front
   *   of the case, where the player's right foot presses, an unrotated frame
   *   with `+Y` up that rides `damperPedalHinge`, `pedal.width` along `X` and
   *   `pedal.depth` along `Z`.
   * - `softPedalHinge` and `softPedal`: the same as far to the left, on a piano
   *   with two or three pedals.
   * - `middlePedalHinge` and `middlePedal`: the same at the middle, on a piano
   *   with three.
   */
  export type Affordance =
    | `${"damper" | "middle" | "soft"}Pedal`
    | `${"damper" | "middle" | "soft"}PedalHinge`
    | "keybed"
    | "lid"
    | "topLid"
    | `key${number}`;

  /** Authored sizes in metres, mass in kilograms and angles in degrees. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Record<Exclude<Dimension, "keys">, number> & {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    white: number;
    blackWidth: number;
    gap: number;
    cheek: number;
    fallboard: number;
    bedThickness: number;
    pedal: IPedal;

    /** What differs from {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /** How a piano is made, in metres unless stated. */
  export interface IBuild {
    /** Thickness of the case's sides, floor, front panels and lid. */
    panel: number;

    /** Depth of the back, which stands for its posts, soundboard and plate. */
    back: number;

    /** How many keys the keyboard has, black ones included. */
    keys: number;

    /** MIDI number of the lowest key: 21 is A0, 36 is C2. */
    lowest: number;

    /**
     * Whether blocks fill the key bed between the keys and the cheeks. Leave them
     * out where the keys reach from cheek to cheek.
     */
    keyBlocks: boolean;

    /** How far the fallboard turns to lie over the keys, degrees. */
    fall: number;

    /** How far the lid opens, degrees. */
    open: number;

    /**
     * The pedals: the damper's alone, with the soft one at 2, or with one between
     * them at 3.
     */
    pedals: 1 | 2 | 3;

    /** Width of a pedal's lever, as a share of its plate's. */
    neck: number;

    /** Play between a lever and its slot in the case, on every side. */
    play: number;
  }

  /** Sizes and hinge travel of every pedal. */
  export interface IPedal {
    /** How far the damper pedal stands right of the middle, and the soft one left. */
    right: number;
    restHeight: number;
    projection: number;
    width: number;
    depth: number;
    thickness: number;
    travel: number;
  }

  /** Reference measurements in metres, kilograms and degrees. */
  export const REFERENCE = {
    width: 1.53,
    height: 1.21,
    depth: 0.61,
    mass: 228,
    keyHeight: 0.7112,
    octave: 0.165,
    keyLength: 0.15,
    blackLength: 0.095,
    dip: 0.01,
    blackRise: 0.0127,
    white: 0.02,
    blackWidth: 0.0137,
    gap: 0.001,
    cheek: 0.06,
    fallboard: 0.015,
    bedThickness: 0.04,
    pedal: {
      right: 0.09,
      restHeight: 0.067,
      projection: 0.095,
      width: 0.047,
      depth: 0.115,
      thickness: 0.012,
      travel: 7.256747307537,
    },
  } as const;
}
