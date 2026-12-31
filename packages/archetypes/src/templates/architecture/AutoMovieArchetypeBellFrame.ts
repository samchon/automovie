import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { BELL_FRAME_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeBellFrame/BELL_FRAME_CONSTANTS";
const { BELL_FRAME_COLORS, BELL_FRAME_FORM, BELL_FRAME_REFERENCE, BELL_FRAME_UNITS } = BELL_FRAME_CONSTANTS;
import { declareBellFramePart } from "../../internal/templates/AutoMovieArchetypeBellFrame/declareBellFramePart";

/** Declares a bell that swings in an open timber frame. */
export namespace AutoMovieArchetypeBellFrame {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Affordance = "step" | "bell" | "clapper" | "lip";
  export type AuthoredDimension =
    | "width" | "depth" | "height" | "postWidth" | "roofRise" | "plinthHeight" | "stepDepth"
    | "bellDiameter" | "bellHeight" | "bellWall" | "bellTravel" | "clapperLength" | "clapperTravel" | "mass";
  export type OpenDimension = "eaves";
  export type Dimension = AuthoredDimension | OpenDimension | "clapperDrop";
  export type Colored = "plinth" | "timber" | "canopy" | "bell" | "lip" | "iron";

  export interface IBellForm {
    readonly drop: number;
    readonly yoke: number;
    readonly crown: number;
    readonly waist: number;
    readonly flareHeight: number;
    readonly lip: number;
    readonly lipHeight: number;
    readonly ball: number;
    readonly rod: number;
    readonly iron: number;
    readonly hanger: number;
  }

  export const BELL_FORM: Readonly<IBellForm> = BELL_FRAME_FORM;

  export const COLORS: Readonly<Record<Colored, string>> = BELL_FRAME_COLORS;

  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = BELL_FRAME_UNITS;

  export const REFERENCE = BELL_FRAME_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<AuthoredDimension | OpenDimension, Measure>>> {
    readonly bell?: Partial<IBellForm>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** Declare a civic bell in an open timber frame as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBellFramePart(params);
  }
}
