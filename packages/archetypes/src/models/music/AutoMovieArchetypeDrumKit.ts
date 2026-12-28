import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../internal/detail-forms/dressModel";
import { DRUM_KIT_BUILD } from "../../internal/drum-kit/DRUM_KIT_BUILD";
import { DRUM_KIT_COLORS } from "../../internal/drum-kit/DRUM_KIT_COLORS";
import { DRUM_KIT_REFERENCE } from "../../internal/drum-kit/DRUM_KIT_REFERENCE";
import { DRUM_UNITS } from "../../internal/drum-kit/DRUM_UNITS";
import { FOOTBOARD_DRAWINGS } from "../../internal/drum-kit/FOOTBOARD_DRAWINGS";
import { createDrumKitArchetype } from "../../internal/drum-kit/createDrumKitArchetype";
import { drumKitDress } from "../../internal/drum-kit/drumKitDress";
import { declareDrumKitPart } from "../../internal/percussion-forms/declareDrumKitPart";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares the seated drum kit of a band. */
export namespace AutoMovieArchetypeDrumKit {
  /**
   * Declare a kit standing on height zero for a right-handed drummer who faces
   * `+Z`, the bass drum's batter head at `Z` zero.
   *
   * @param params Source location, optional scene ID and every dimension.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    const { detail, ...kit } = params;
    return dressModel(
      createDrumKitArchetype(kit, seed),
      detail,
      drumKitDress(kit.build),
      () => FOOTBOARD_DRAWINGS,
    );
  }

  /**
   * A seated kit as a composable part, at the sizes of {@link REFERENCE} where the author states
   * no other.
   *
   * It stands as {@link create} stands it, on rubber feet, and its places have the names of
   * {@link Affordance}. `beaterFace` beside them is the beater's front, which meets `bassDrum`
   * where the pedal is down. The reference mass holds for the reference sizes, and any other kit
   * weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDrumKitPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "hiHatGap" | "mass" | "pedalTravel">, PartMeasure>>
    > {
    /** Distance between the open hi-hats, which a whole press of their pedal shuts, metres. */
    readonly hiHatGap?: number;

    /** How far either pedal goes down, degrees. */
    readonly pedalTravel?: number;
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole kit, kilograms. */
    readonly kg?: number;
  }

  /**
   * - `seat`: the throne's top.
   * - `snare`, `tomHigh`, `tomFloor`: the drum heads a stick strikes.
   * - `bassDrum`: the batter head the beater strikes, facing `-Z`.
   * - `hiHat`, `rideCymbal`, `crashCymbal`: the bow of each cymbal on the
   *   drummer's side, between its bell and its edge.
   * - `kickPedal`, `hiHatPedal`: hinges at the heels, pressing the toes down.
   * - `kickPlate`, `hiHatPlate`: the top of each pedal's plate, where the sole
   *   lies, `+X` to the drummer's left. It goes down with its hinge.
   * - `kickBeater`: the beater's swing onto the batter head; follows
   *   `kickPedal`.
   * - `hiHatRod`: the upper hi-hat's way down onto the lower one; follows
   *   `hiHatPedal`.
   * - `rideTilt`, `crashTilt`: a hung cymbal tipped on its felt, the edge toward
   *   the drummer down, or up in reverse.
   */
  export type Affordance =
    | "seat"
    | "snare"
    | "tomHigh"
    | "tomFloor"
    | "bassDrum"
    | "hiHat"
    | "rideCymbal"
    | "crashCymbal"
    | "kickPedal"
    | "hiHatPedal"
    | "kickPlate"
    | "hiHatPlate"
    | "kickBeater"
    | "hiHatRod"
    | "rideTilt"
    | "crashTilt";

  /**
   * Sizes in metres, `pedalTravel` in degrees and the mass in kilograms.
   * Heights are of the seat's top, the struck heads of the snare drum and
   * the high tom, the upper hi-hat's lower face, both hung cymbals' lower faces and the middle of a
   * level pedal. `hiHatGap` parts the open hi-hats. `standDiameter` is of every
   * stand's column and `standSpread` how far a cymbal stand's feet reach.
   *
   * Each piece stands where its author puts its middle: `Side` to the drummer's
   * side it belongs to, `Back` behind the batter head and `Front` before it. The
   * snare, high tom, hi-hat and crash stand to the left, the floor tom and ride
   * to the right. The kick pedal stands under its beater and the hi-hat's under
   * its column. A kit whose pieces would meet is reported.
   */
  export type Dimension =
    | "throneHeight"
    | "throneDiameter"
    | "bassDiameter"
    | "bassDepth"
    | "snareDiameter"
    | "snareDepth"
    | "snareHeight"
    | "tomDiameter"
    | "tomDepth"
    | "tomHeight"
    | "floorTomDiameter"
    | "floorTomDepth"
    | "hiHatDiameter"
    | "hiHatHeight"
    | "hiHatGap"
    | "cymbalDiameter"
    | "rideHeight"
    | "crashHeight"
    | "pedalLength"
    | "pedalHeight"
    | "pedalTravel"
    | "standDiameter"
    | "standSpread"
    | "snareSide"
    | "snareBack"
    | "tomSide"
    | "tomFront"
    | "floorTomSide"
    | "floorTomBack"
    | "hiHatSide"
    | "hiHatBack"
    | "rideSide"
    | "rideFront"
    | "crashSide"
    | "crashFront"
    | "throneBack"
    | "mass";

  /** Source location, optional scene ID and every dimension. */
  export interface IParams
    extends Record<Dimension, number>, AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;

    /** What the kit is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** How a kit is made. */
  export interface IBuild {
    /** The kick pedal's beater. */
    beater: IBeater;

    /** Every cymbal, in its diameters. */
    cymbal: ICymbal;

    /** Every drum. */
    drum: IDrum;

    /** Both pedals, in pedal lengths. */
    pedal: IPedal;

    /** How far the feet stand from a column, in seat or drum diameters. */
    legs: ILegs;

    /** The two spurs of the bass drum. */
    spurs: ISpurs;

    /** Every stand, in its column's diameters. */
    stand: IStand;

    /** Height of each column's lower end, in seat or drum diameters, and a cymbal's of its feet's reach. */
    feet: IFeet;

    /** Which way the three legs of each stand point. */
    headings: IHeadings;

    /** The throne's seat, in its diameters. */
    seat: ISeat;
  }

  /** The beater and its axle. */
  export interface IBeater {
    /** Height of the axle, of the bass drum's diameter. */
    axle: number;

    /** Length of the rod, of the bass drum's diameter. */
    rod: number;

    /** Diameter of the head, of the pedal's length. */
    head: number;

    /** Degrees the beater swings for each degree of the pedal. */
    gearing: number;

    /** Thickness of the axle, of its posts'. */
    bar: number;

    /** Thickness of the rod, of the posts'. */
    wire: number;
  }

  /** A cymbal, in its diameters. */
  export interface ICymbal {
    /** Thickness of the bow. */
    bow: number;

    /** Rows of the bell from the bow up. */
    bell: readonly IBellRow[];

    /** How far a hung cymbal tips either way, degrees. */
    tilt: number;

    /** What the felts and the weight of a hung cymbal do to its tilt. */
    felt: IFelt;

    /** Width and depth of the place a stick strikes on the bow. */
    struck: number;
  }

  /** How a struck cymbal comes to rest on its felts. */
  export interface IFelt {
    /** Moment that levels it, newton metres per radian. */
    stiffness: number;

    /** Moment that slows it, newton metres per radian per second. */
    damping: number;

    /** Moment below which it does not start to tip, newton metres. */
    friction: number;
  }

  /** One row of a bell. */
  export interface IBellRow {
    /** Its height over the bow. */
    up: number;

    /** Its diameter. */
    wide: number;
  }

  /** A drum. */
  export interface IDrum {
    /** Thickness of the shell, of the diameter. */
    shell: number;

    /** Thickness of a skin, of the depth. */
    skin: number;

    /** The hoops round both skins. */
    hoop: IHoop;
  }

  /** A hoop. */
  export interface IHoop {
    /** Its diameter, of the drum's. */
    wide: number;

    /** Its height, of the drum's depth. */
    height: number;

    /** How far it stands over the skin, of the drum's depth. */
    proud: number;
  }

  /** A pedal and its floor frame, in pedal lengths. */
  export interface IPedal {
    /** Width of the plate. */
    plate: number;

    /** Thickness of the plate. */
    thickness: number;

    /** Distance between the frame's two rails. */
    frame: number;

    /** Diameter of a rail. */
    rail: number;

    /** Length of the heel block. */
    heel: number;

    /** The cut of the plate's edges. */
    bevel: number;

    /** How far the rails reach behind the hinge. */
    behind: number;

    /** Where the bar across the rails lies ahead of the hinge, under the beater's axle. */
    toe: number;

    /** Where the hi-hat's rod meets its plate, ahead of the hinge. */
    under: number;
  }

  /** How far each piece's feet stand from its column. */
  export interface ILegs {
    /** Of the throne, in seat diameters. */
    throne: number;

    /** Of the snare drum's stand, in its diameters. */
    snare: number;

    /** Of the floor tom's legs, in its diameters. */
    floorTom: number;
  }

  /** A stand, in its column's diameters unless a line says otherwise. */
  export interface IStand {
    /** Thickness of a leg. */
    leg: number;

    /** Bore of a cymbal and its felt. */
    bore: number;

    /** Thickness of the rod through a cymbal. */
    spike: number;

    /** Thickness of the felt under a hung cymbal. */
    felt: number;

    /** Width of that felt. */
    feltWide: number;

    /** The nut over each cymbal: how wide and how high it is. */
    nut: { readonly width: number; readonly height: number };

    /** How far the rod stands over a hung cymbal's lower face. */
    overHung: number;

    /** How far the rod stands over the upper hi-hat's lower face. */
    overHiHat: number;

    /** How far the hi-hat's column begins over its pedal, in pedal lengths. */
    overPedal: number;
  }

  /** Where the columns end over the floor. */
  export interface IFeet {
    /** Of the throne, in seat diameters. */
    throne: number;

    /** Of the snare drum's stand, in its diameters. */
    snare: number;

    /** Of a cymbal's stand, of its feet's reach. */
    cymbal: number;
  }

  /** Three headings about a column, degrees from `+Z` toward `+X`. */
  export type Legs = readonly [number, number, number];

  /** The headings of every stand's legs. */
  export interface IHeadings {
    throne: Legs;
    snare: Legs;
    floorTom: Legs;
    hiHat: Legs;
    rideCymbal: Legs;
    crashCymbal: Legs;
  }

  /** The throne's seat, in its diameters. */
  export interface ISeat {
    /** Its thickness. */
    height: number;

    /** Its width at its upper and lower face. */
    edge: number;

    /** Height of the slope at either face. */
    bevel: number;
  }

  /** The bass drum's spurs. */
  export interface ISpurs {
    /** Their place behind the batter head, of the drum's depth. */
    along: number;

    /** How far each foot stands aside, of the drum's diameter. */
    out: number;
  }

  /** The build of a kit whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = DRUM_KIT_BUILD;

  /**
   * What of a kit has a color of its own:
   *
   * - `chrome`: stands, legs, hoops and the beater's rod.
   * - `steel`: rails, posts and the axle of a pedal.
   * - `felt`: felts of the cymbals.
   * - `seat`: the seat.
   * - `beater`: the beater's head.
   * - `plate`: a pedal's plate.
   * - `heel`: a pedal's heel block.
   * - `shell`: the drums' shells.
   * - `skin`: the drums' skins.
   * - `cymbal`: the cymbals.
   */
  export type Colored =
    | "chrome"
    | "steel"
    | "felt"
    | "seat"
    | "beater"
    | "plate"
    | "heel"
    | "shell"
    | "skin"
    | "cymbal";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = DRUM_KIT_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    DRUM_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /**
   * One kit in metres, degrees and kilograms. The drums are Yamaha's shell pack
   * SBP2F5 without its second tom: bass drum 22 x 17 in, floor tom 16 x 15 in,
   * tom 12 x 8 in, snare drum 14 x 5.5 in. The cymbals, the throne, the pedals,
   * every place and the mass are estimates.
   */
  export const REFERENCE = DRUM_KIT_REFERENCE;
}
