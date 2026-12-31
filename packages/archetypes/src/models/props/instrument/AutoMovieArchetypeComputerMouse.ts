import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { MOUSE_BUILD } from "../../../internal/computer-mouse/MOUSE_BUILD";
import { MOUSE_COLORS } from "../../../internal/computer-mouse/MOUSE_COLORS";
import { MOUSE_UNITS } from "../../../internal/computer-mouse/MOUSE_UNITS";
import { createMouseArchetype } from "../../../internal/computer-mouse/createMouseArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareMousePart } from "../../../internal/device-forms/declareMousePart";
import { declareMousepadPart } from "../../../internal/device-forms/declareMousepadPart";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a desktop mouse, or the mousepad it slides on. */
export namespace AutoMovieArchetypeComputerMouse {
  /**
   * Declare a mouse with its buttons and wheel toward `+Z` and its left button
   * toward `+X`, or a flat pad, resting at height zero.
   *
   * @param params Source location, optional scene ID, the kind and every
   *   dimension of that kind.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    const { detail, ...own } = params;
    return dressModel(
      createMouseArchetype(own, seed),
      detail,
      PROP_DETAILS.mouse,
    );
  }

  /**
   * A mouse or its pad as a composable part, at the sizes of {@link REFERENCE} where the
   * author states no other.
   *
   * Both buttons and the endless wheel are controls and sites by the names of
   * {@link Affordance}, and each moves by itself. A reference mass holds for the reference
   * sizes, and any other thing weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    const build: IBuild = { ...BUILD, ...params.build };
    return params.kind === "mousepad"
      ? declareMousepadPart(params, REFERENCE.mousepad, build)
      : declareMousePart(params, REFERENCE.mouse, build);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** A `mouse` when absent. */
    readonly kind?: Kind;
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole thing, kilograms. */
    readonly kg?: number;
  }

  /** `mouse`, or the `mousepad` it rests on. */
  export type Kind = "mouse" | "mousepad";

  /**
   * - `grip`: the hand's grasp of the mouse's sides.
   * - `palmRest`: the rear top the palm rests on.
   * - `leftButton`, `rightButton`: buttons pressed along `-Y`.
   * - `scrollWheel`: the wheel turning about model `X`.
   * - `baseSlide`: the underside that slides over the desk or pad.
   * - `padTop`: a mousepad's writing face.
   */
  export type Affordance =
    | "grip"
    | "palmRest"
    | "leftButton"
    | "rightButton"
    | "scrollWheel"
    | "leftButtonPush"
    | "rightButtonPush"
    | "scrollWheelGrip"
    | "baseSlide"
    | "padTop";

  /** A mouse's sizes and button travel, or a pad's sizes, and the mass. */
  export type Dimension =
    | "width"
    | "length"
    | "height"
    | "wheelRadius"
    | "wheelWidth"
    | "clickTravel"
    | "padWidth"
    | "padDepth"
    | "padThickness"
    | "mass";

  /** Source location, optional scene ID, the kind and its dimensions. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    kind: Kind;

    /** What the mouse or the pad is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** How a mouse is made, in shares of its length, width and height. */
  export interface IBuild {
    /** Cross sections of the shell behind its buttons, from the heel on. */
    heel: readonly ISection[];

    /** The two button plates. */
    plates: IPlates;

    /** The shell's last section, before the plates. */
    nose: ISection;

    /** The outline of either side in every section, from the desk up to the flat top. */
    flank: readonly IFlank[];

    /** Where a hand holds the shell, of the length. */
    hold: Readonly<{ along: number; length: number }>;

    /** Where the palm rests on the shell, of the width and the length. */
    palm: Readonly<{ along: number; width: number; length: number }>;

    /** The face that slides on the desk, of the width and the length. */
    slide: Readonly<{ width: number; length: number }>;

    /** The wheel between the plates. */
    wheel: IWheel;

    /** Radius of a pad's corners, of its depth. */
    corner: number;
  }

  /** One cross section of the shell. */
  export interface ISection {
    /** Its place along the mouse from the middle, of the length. */
    z: number;

    /** Half its breadth, of the width. */
    side: number;

    /** Half the breadth of its flat top, of the width. */
    top: number;

    /** Its height, of the mouse's. */
    height: number;
  }

  /**
   * One corner of a section's side. It stands `side` times half the section's breadth
   * plus `top` times half its flat top away from the middle.
   */
  export interface IFlank {
    /** Its height, of the section's. */
    height: number;

    side: number;
    top: number;
  }

  /** The button plates, which lie on the shell between two sections. */
  export interface IPlates {
    /** The shell under their rear end. */
    back: ISection;

    /** The shell under their front end. */
    front: ISection;

    /** Their thickness, of the height. */
    thickness: number;

    /** Half the breadth of their upper face, of the width. */
    shoulder: number;

    /** Where a finger presses, of the width and the length. */
    finger: IFinger;
  }

  /** A finger's place on the left button; the right one mirrors it. */
  export interface IFinger {
    across: number;
    along: number;
  }

  /** The scroll wheel. */
  export interface IWheel {
    /** Its axle's place, of the length. */
    along: number;

    /** How far it stands over the plates, of its radius. */
    proud: number;

    /** The space between the plates, of its width. */
    slot: number;
  }

  /** The build of a mouse whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = MOUSE_BUILD;

  /**
   * What of a mouse and its pad has a color of its own:
   *
   * - `pad`: the pad.
   * - `body`: the mouse's body.
   * - `button`: its buttons.
   * - `wheel`: its wheel.
   */
  export type Colored = "pad" | "body" | "button" | "wheel";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = MOUSE_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MOUSE_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { mouse: {}, mousepad: {} };

  /** One layout of each kind, in metres and kilograms; its sizes are estimates. */
  export const REFERENCE = {
    mouse: {
      width: 0.064,
      length: 0.11,
      height: 0.036,
      wheelRadius: 0.012,
      wheelWidth: 0.007,
      clickTravel: 0.001,
      mass: 0.09,
    },
    mousepad: {
      padWidth: 0.25,
      padDepth: 0.21,
      padThickness: 0.004,
      mass: 0.12,
    },
  } as const satisfies Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  >;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      mouse: true,
      mousepad: true,
    }),
  } as const;
}
