import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { DOOR_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeDoor/DOOR_CONSTANTS";
const { DOOR_BANDS, DOOR_BUILD, DOOR_COLORS, DOOR_PLATE, DOOR_PLATE_HEIGHT, DOOR_PULL, DOOR_PULL_HEIGHT, DOOR_SIZES, DOOR_UNITS } = DOOR_CONSTANTS;
import { declareDoorPart } from "../../internal/templates/AutoMovieArchetypeDoor/declareDoorPart";

/** Creates framed doors with articulated leaves and named hand contacts. */
export namespace AutoMovieArchetypeDoor {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Chooses rotation about a hinge or translation along the frame. */
  export type Kind = "hinged" | "sliding";
  /** Lists the leaf motions accepted by the factory. */
  export const KINDS: readonly Kind[] = ["hinged", "sliding"];
  /** Chooses a lever, knob, or push plate and pull bar for a hinged leaf. */
  export type Hardware = "lever" | "knob" | "plate";
  /** Lists the hardware choices accepted for a hinged leaf. */
  export const HARDWARE: readonly Hardware[] = ["lever", "knob", "plate"];

  /** Pull bar centre of a push plate door above the threshold, in metres. */
  export const PULL_HEIGHT: number = DOOR_PULL_HEIGHT;
  /** Push plate centre above the threshold, in metres. */
  export const PLATE_HEIGHT: number = DOOR_PLATE_HEIGHT;
  /** Model push plate width and height, in metres. */
  export const PLATE = DOOR_PLATE;
  /** The pull bar's length and clearance from the leaf, metres. */
  export const PULL = DOOR_PULL;

  /** The affordance ids exposed by a door. */
  export type Affordance =
    | "hinge" | "leaf" | "slide" | "aperture" | "pull" | "push"
    | "latch" | "keyhole" | "deadboltThumbturn" | "deadbolt"
    | "latchBolt" | "knockPanel";

  /** The free dimensions, metres unless stated. */
  export type Dimension =
    | "width" | "height" | "thickness" | "hardwareHeight" | "backset"
    | "grip" | "projection" | "latchTurn" | "swing" | "force" | "mass";

  /** The free dimensions including optional deadbolt dimensions. */
  export type DrawDimension =
    | Dimension
    | "deadboltRise"
    | "deadboltCylinderDiameter"
    | "deadboltCylinderProjection"
    | "deadboltThumbturnLength"
    | "deadboltTurn";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = DOOR_UNITS;

  /** Standard nominal door sizes and Schlage ND lever styles, metres. */
  export const SIZES = DOOR_SIZES;

  export type Width = keyof typeof SIZES.width;
  export type Height = keyof typeof SIZES.height;
  export type Thickness = keyof typeof SIZES.thickness;
  export type Backset = keyof typeof SIZES.backset;
  export type Lever = keyof typeof SIZES.lever;

  /** The make of a deadbolt, metres unless stated. */
  export interface IDeadboltBuild {
    readonly throw: number;
    readonly sunk: number;
    readonly holds: number;
    readonly diameter: number;
    readonly rose: number;
    readonly thumbturnHeight: number;
    readonly thumbturnDepth: number;
    readonly keywayWidth: number;
    readonly keywayHeight: number;
    readonly keywayDepth: number;
  }

  /** What a door is made to, metres unless stated. */
  export interface IBuild {
    readonly jamb: number;
    readonly frame: number;
    readonly rest: number;
    readonly bar: number;
    readonly plate: { readonly width: number; readonly height: number; readonly y: number; readonly thickness: number };
    readonly pull: { readonly length: number; readonly clearance: number; readonly y: number };
    readonly latchBolt: { readonly throw: number; readonly height: number; readonly thickness: number; readonly release: number };
    readonly deadbolt: IDeadboltBuild;
    readonly strike: number;
    readonly breaking: number;
  }

  /** The build a door takes where the author states none. */
  export const BUILD: Readonly<IBuild> = DOOR_BUILD;

  /** The energy of a blow that breaks a hinged leaf out of its frame, joules. */
  export const BREAKING: number = BUILD.breaking;

  /** Named color slots of a door. */
  export type Colored = "leaf" | "frame" | "metal" | "bolt" | "keyway";

  /** The colors where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = DOOR_COLORS;

  /** The band of each free dimension of a door, by hardware and for a sliding door. */
  export const BANDS: Readonly<Record<Hardware | "sliding", Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>> = DOOR_BANDS;

  /** Discrete choices accepted by a door. */
  export const CHOICES = { kind: KINDS, hardware: HARDWARE } as const;

  /** An optional deadbolt lock: its cylinder, thumbturn, rise and turn. */
  export interface IDeadbolt {
    readonly rise: Measure;
    readonly cylinderDiameter: Measure;
    readonly cylinderProjection: Measure;
    readonly thumbturnLength: Measure;
    readonly turn: Measure;
  }

  /** Parameters for declaring a framed hinged or sliding door as a reusable part. */
  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly kind?: Kind;
    readonly hinge?: "left" | "right";
    readonly hardware?: Hardware;
    readonly deadbolt?: IDeadbolt;
    readonly nominalWidth?: Width;
    readonly nominalHeight?: Height;
    readonly nominalThickness?: Thickness;
    readonly latchBackset?: Backset;
    readonly lever?: Lever;
    readonly build?: Readonly<{
      readonly jamb?: number;
      readonly frame?: number;
      readonly rest?: number;
      readonly bar?: number;
      readonly strike?: number;
      readonly breaking?: number;
      readonly plate?: Partial<IBuild["plate"]>;
      readonly pull?: Partial<IBuild["pull"]>;
      readonly latchBolt?: Partial<IBuild["latchBolt"]>;
      readonly deadbolt?: Partial<IDeadboltBuild>;
    }>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Authored input alias matching {@link IPartParams}. */
  export type IInput = IPartParams;

  /** Declare a framed hinged or sliding door as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDoorPart(params);
  }
}
