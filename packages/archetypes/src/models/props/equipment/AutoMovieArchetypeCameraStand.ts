import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { CAMERA_STAND_BUILD } from "../../../internal/camera-stand/CAMERA_STAND_BUILD";
import { CAMERA_STAND_COLORS } from "../../../internal/camera-stand/CAMERA_STAND_COLORS";
import { CAMERA_STAND_DRESS } from "../../../internal/camera-stand/CAMERA_STAND_DRESS";
import { CAMERA_STAND_UNITS } from "../../../internal/camera-stand/CAMERA_STAND_UNITS";
import { createCameraStandArchetype } from "../../../internal/camera-stand/createCameraStandArchetype";
import { drawCameraStand } from "../../../internal/camera-stand/drawCameraStand";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareCameraStandPart } from "../../../internal/stand-forms/declareCameraStandPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a phone or camera tripod, plain or with a ring light. */
export namespace AutoMovieArchetypeCameraStand {
  /**
   * Declare a tripod resting at height zero, its clamp facing `+Z`.
   *
   * Use `detail: "high"` to show the locks of its legs and column, its rubber feet, the
   * ribbed jaws and the sunk diffuser of a ring light.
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
      createCameraStandArchetype(own, seed),
      detail,
      CAMERA_STAND_DRESS,
      () => drawCameraStand(own),
    );
  }

  /**
   * A stand as a composable part, at the sizes of {@link REFERENCE} where the author states no
   * other.
   *
   * It stands as {@link create} stands it, and its places have the names of
   * {@link Affordance}, with `foot0` to `foot2` on the ground. A reference mass holds for the reference sizes, and any other stand
   * weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCameraStandPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Colours of the built-in pieces, overriding only the named entries of {@link COLORS}. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** `tripod` when absent, which has no ring light's sizes. */
    readonly kind?: Kind;
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole stand, kilograms. */
    readonly kg?: number;
  }

  /** The plain tripod, or the one with a ring light round the clamp. */
  export type Kind = "tripod" | "ringLightStand";

  /**
   * - `mount`: the seat of the camera or phone on the clamp's lower jaw.
   * - `lensTarget`: the gaze point in the middle of the clamp, which is the
   *   ring's middle too, facing `+Z`, where a production lights a ring light.
   * - `heightCollar`: the grip at the top of the column's sleeve.
   * - `powerSwitch`: the button below that grip.
   * - `height`: the column's draw.
   * - `pan`, `tilt`: the head's turn about the column and its nod, positive down.
   * - `clampOpening`: the upper jaw's draw against its spring.
   * - `legFold0` to `legFold2`: each leg's hinge at the hub, spread at zero and
   *   folding down under the hub, for a stand that is carried.
   * - `legSection0` to `legSection2`: each leg's lower section, drawn out at zero
   *   and pushed up into the leg.
   */
  export type Affordance =
    | "mount"
    | "lensTarget"
    | "heightCollar"
    | "powerSwitch"
    | "height"
    | "pan"
    | "tilt"
    | "clampOpening"
    | `legFold${0 | 1 | 2}`
    | `legSection${0 | 1 | 2}`;

  /**
   * Sizes in metres, turns in degrees and the mass in kilograms. `clampHeight`
   * is the resting distance between the jaws, `ringDiameter` the ring's
   * diameter to the middle of its tube.
   */
  export type Dimension =
    | "spread"
    | "hubHeight"
    | "legDiameter"
    | "columnDiameter"
    | "columnHeight"
    | "columnTravel"
    | "overlap"
    | "plateWidth"
    | "plateDepth"
    | "plateThickness"
    | "clampHeight"
    | "clampTravel"
    | "switchDiameter"
    | "switchTravel"
    | "panTravel"
    | "tiltDown"
    | "tiltUp"
    | "ringDiameter"
    | "ringThickness"
    | "mass";

  /** How a stand is made, in shares of the column's or a leg's diameter. */
  export interface IBuild {
    /** The sleeve's outer diameter, of the column's. */
    sleeve: number;

    /** The sleeve's bore, of the column's diameter. */
    bore: number;

    /** The ring light's clamp post, of the column's diameter. */
    post: number;

    /** The knob's thickness, of its own diameter. */
    knob: number;

    /** How far the knob's middle lies below the grip, of the knob's diameter. */
    knobBelow: number;

    /** The clamp's back plate, of the plates' width, and its bevel, of their thickness. */
    clamp: Readonly<{ back: number; bevel: number }>;

    /** The three legs. */
    leg: ILeg;
  }

  /** One leg of two sections. */
  export interface ILeg {
    /** Distance of its pivot from the axis, in column diameters. */
    pivot: number;

    /** Where the upper section ends, of the way down to the foot. */
    upper: number;

    /** Where the lower section begins, of the same way. */
    lower: number;

    /** Diameter of the lower section, of the leg's. */
    rod: number;

    /** How far the lower section is pushed in, of the hub's height. */
    draw: number;

    /** How far the leg folds, degrees. */
    fold: number;
  }

  /** The build of a stand whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = CAMERA_STAND_BUILD;

  /**
   * What of a stand has a color of its own:
   *
   * - `leg`: the legs, the head and the clamp's post.
   * - `tube`: the column and the legs' lower rods.
   * - `hub`: the hub and the sleeve.
   * - `knob`: the power switch.
   * - `clamp`: the phone clamp.
   * - `ring`: the ring light.
   */
  export type Colored = "leg" | "tube" | "hub" | "knob" | "clamp" | "ring";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = CAMERA_STAND_COLORS;

  /** Source location, optional scene ID, the kind, its dimensions and build. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    kind: Kind;

    /** What the stand is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CAMERA_STAND_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { tripod: {}, ringLightStand: {} };

  const layout = {
    spread: 0.6,
    hubHeight: 0.35,
    legDiameter: 0.018,
    columnDiameter: 0.028,
    columnHeight: 1.1,
    columnTravel: 0.2,
    overlap: 0.25,
    plateWidth: 0.07,
    plateDepth: 0.05,
    plateThickness: 0.008,
    clampHeight: 0.06,
    clampTravel: 0.04,
    switchDiameter: 0.015,
    switchTravel: 0.001,
    panTravel: 170,
    tiltDown: 45,
    tiltUp: 60,
    mass: 1.2,
  } as const;

  /** One layout of each kind; its sizes are estimates. */
  export const REFERENCE = {
    tripod: layout,
    ringLightStand: {
      ...layout,
      ringDiameter: 0.32,
      ringThickness: 0.035,
      mass: 1.6,
    },
  } as const satisfies Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  >;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      tripod: true,
      ringLightStand: true,
    }),
  } as const;
}
