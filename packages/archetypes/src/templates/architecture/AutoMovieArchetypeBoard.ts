import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { BOARD_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeBoard/BOARD_CONSTANTS";
const { BOARD_BANDS, BOARD_COLORS, BOARD_FORMS, BOARD_REFERENCE, BOARD_SIZES, BOARD_UNITS } = BOARD_CONSTANTS;
import { declareBoardPart } from "../../internal/templates/AutoMovieArchetypeBoard/declareBoardPart";

/** Declares a whiteboard, a blackboard or a notice board on a wall. */
export namespace AutoMovieArchetypeBoard {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Kind = "whiteboard" | "blackboard" | "noticeBoard";
  export const KINDS: readonly Kind[] = ["whiteboard", "blackboard", "noticeBoard"];

  export interface IForm {
    readonly name: string;
    readonly color: string;
    readonly tray: boolean;
  }

  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = BOARD_FORMS;

  export type Colored = "board" | "tray";
  export const COLORS = BOARD_COLORS;
  export type Affordance = "face" | "top";
  export type Dimension = "width" | "height" | "depth" | "tray" | "trayHeight" | "mount" | "mass";
  export type Source = "published" | "specimen";

  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = BOARD_UNITS;

  export const SIZES = BOARD_SIZES;

  export interface IKindSizes {
    whiteboard: keyof typeof SIZES.whiteboard;
    blackboard: keyof typeof SIZES.blackboard;
    noticeBoard: keyof typeof SIZES.noticeBoard;
  }
  export type Size = IKindSizes[Kind];

  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>> = BOARD_BANDS;

  export const CHOICES = { kind: KINDS } as const;
  export const REFERENCE = BOARD_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly kind?: Kind;
    readonly form?: IForm;
    readonly source?: Source;
    readonly size?: Size;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IFormedParams = IPartParams;
  export type IInput = IPartParams;

  /** Declare a wall-mounted board as a reusable part exposing `face` (and `top` when a tray is present). */
  export function part(params: IPartParams = { kind: "whiteboard" }): IAutoMoviePartAssembly {
    return declareBoardPart(params);
  }
}
