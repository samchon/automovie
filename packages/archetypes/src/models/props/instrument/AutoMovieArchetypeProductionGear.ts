import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { PRODUCTION_BUILD } from "../../../internal/production-gear/PRODUCTION_BUILD";
import { PRODUCTION_COLORS } from "../../../internal/production-gear/PRODUCTION_COLORS";
import { PRODUCTION_UNITS } from "../../../internal/production-gear/PRODUCTION_UNITS";
import { createProductionGearArchetype } from "../../../internal/production-gear/createProductionGearArchetype";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import { declareBoomPolePart } from "../../../internal/stand-forms/declareBoomPolePart";
import { declareCameraRigPart } from "../../../internal/stand-forms/declareCameraRigPart";
import { declareClapperboardPart } from "../../../internal/stand-forms/declareClapperboardPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares the equipment of a film crew: slate, boom pole and camera rig. */
export namespace AutoMovieArchetypeProductionGear {
  /**
   * Declare a slate standing on height zero, a boom pole lying along `+X`, or a
   * camera rig with its lens toward `+Z`.
   *
   * @param params Source location, optional scene ID, the kind and every
   *   dimension of that kind.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    const { detail, ...own } = params;
    return dressModel(
      createProductionGearArchetype(own, seed),
      detail,
      PROP_DETAILS.productionGear,
    );
  }

  /**
   * One kind as a composable part, at the sizes of {@link REFERENCE} where the author states no
   * other.
   *
   * It stands or lies as {@link create} lays it, and its places have the names of
   * {@link Affordance}. The camera rig also has `foot0` to `foot2` on the ground. A reference
   * mass holds for the reference sizes, and any other thing weighs by its matter unless `kg`
   * states it.
   */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    const build: IBuild = { ...BUILD, ...params.build };
    switch (params.kind) {
      case "clapperboard":
        return declareClapperboardPart(params, REFERENCE.clapperboard, build);
      case "boomPole":
        return declareBoomPolePart(params, REFERENCE.boomPole, build);
      case "tripodCameraRig":
        return declareCameraRigPart(params, REFERENCE.tripodCameraRig, build);
    }
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The kind and what differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kind: Kind;
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole thing, kilograms. */
    readonly kg?: number;
  }

  /** A clapperboard, a boom pole or a tripod camera rig. */
  export type Kind = "clapperboard" | "boomPole" | "tripodCameraRig";

  /**
   * - Clapperboard: `slateGrip`, `stickGrip` and the `hinge` of its clap stick.
   * - Boom pole: `lowerGrip`, `upperGrip`, `micCapsule` and the `extension`
   *   slider.
   * - Camera rig: `panGrip`, `viewfinder`, the `pan`, `tilt` and `focusRing`
   *   joints, and `focusGrip`, the finger grip round the focus ring from below,
   *   clear of the tab on its top. It turns with the ring. Each leg folds in at
   *   `legFold0` to `legFold2` until it hangs straight, and its lower section is
   *   pushed up at `legSection0` to `legSection2`.
   */
  export type Affordance =
    | "slateGrip"
    | "stickGrip"
    | "hinge"
    | "lowerGrip"
    | "upperGrip"
    | "micCapsule"
    | "extension"
    | "panGrip"
    | "viewfinder"
    | "pan"
    | "tilt"
    | "focusRing"
    | "focusGrip"
    | `legFold${0 | 1 | 2}`
    | `legSection${0 | 1 | 2}`;

  /**
   * Sizes in metres, each joint's limits in degrees and the mass in kilograms.
   * `headHeight` is the top of the hub where the legs meet, `spread` twice the
   * way from the axis to the middle of a foot; the camera stands on the head's
   * plate above them.
   */
  export type Dimension =
    | "width"
    | "height"
    | "thickness"
    | "stickHeight"
    | "clapTravel"
    | "diameter"
    | "outerLength"
    | "innerDiameter"
    | "innerLength"
    | "extension"
    | "micDiameter"
    | "micLength"
    | "headHeight"
    | "spread"
    | "legDiameter"
    | "columnDiameter"
    | "cameraWidth"
    | "cameraHeight"
    | "cameraDepth"
    | "lensDiameter"
    | "lensLength"
    | "handleLength"
    | "panTravel"
    | "tiltDown"
    | "tiltUp"
    | "focusTravel"
    | "mass";

  /** Source location, optional scene ID, the kind and its dimensions. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    kind: Kind;

    /** How it is made; what is absent is as in {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What of the gear has a colour of its own. */
  export type Colored = keyof typeof PRODUCTION_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = PRODUCTION_COLORS;

  /** How the gear is made. Each kind reads its own rows. */
  export interface IBuild {
    /** The clapperboard's striped sticks and their hinge. */
    sticks: ISticks;

    /** The boom pole's two hand sleeves. */
    sleeve: ISleeve;

    /** The collar that locks the inner tube, of the pole's diameter. */
    collar: number;

    /** The microphone's outline from its foot, at least two rows. */
    capsule: readonly ICapsuleRow[];

    /** A tripod leg, a tube with a rod that slides in it. */
    leg: ILeg;

    /** The fluid head, in column diameters. */
    head: IHead;

    /** The pan handle. */
    handle: IHandle;

    /** The lens and its focus ring. */
    lens: ILens;

    /** The viewfinder on the camera, of the camera's sizes. */
    finder: IFinder;

    /** How far the edges of each body are cut. */
    edge: IEdges;
  }

  /** The bevels along the edges of the bodies. */
  export interface IEdges {
    /** Of the slate and its sticks, of their thickness. */
    slate: number;

    /** Of the head's neck and plate, in column diameters. */
    head: number;

    /** Of the camera, of its height. */
    camera: number;

    /** Of the viewfinder, of its own height. */
    finder: number;
  }

  /** Two sticks and the bolt they turn on. */
  export interface ISticks {
    /** How many pale stripes each stick has. */
    stripes: number;

    /** A stripe's width, of the stick's length; the dark ones are as wide. */
    stripe: number;

    /** How far a stripe leans over from its middle, of the stick's length. */
    lean: number;

    /** Bare height above and below each stripe, of the stick's. */
    bare: number;

    /** Depth of a stripe, of the slate's thickness; above 1 it stands proud. */
    proud: number;

    /** The bolt's diameter, of the stick's height. */
    bolt: number;

    /** The bolt's length, of the slate's thickness. */
    boltLength: number;

    /** Where a hand holds the upper stick. */
    grip: IStickGrip;
  }

  /** A hand's place on the upper stick, in lengths of the stick. */
  export interface IStickGrip {
    /** Its middle, from the stick's middle away from the hinge. */
    at: number;
    length: number;
  }

  /** A pole's hand sleeve. */
  export interface ISleeve {
    /** Its length, of the outer tube's. */
    length: number;

    /** Its diameter, of the tube's. */
    diameter: number;

    /** Where the upper one ends before the tube's middle, of the tube's length. */
    upper: number;
  }

  /** The microphone's width at one place along it. */
  export interface ICapsuleRow {
    /** The place, of its length. */
    at: number;

    /** The width there, of its diameter. */
    width: number;
  }

  /** A tripod leg in two sections. */
  export interface ILeg {
    /** Distance of its pivot from the axis, in column diameters. */
    pivot: number;

    /** Where the upper section ends, of the way down to the foot. */
    upper: number;

    /** Where the lower section begins, of the same way. */
    lower: number;

    /** Diameter of the lower section, of the leg's. */
    rod: number;
  }

  /** A fluid head, each size in column diameters. */
  export interface IHead {
    /** Diameter of the pan base. */
    base: number;

    /** Height of the pan base. */
    baseHeight: number;

    /** Width of the neck between the pan base and the drum. */
    neck: number;

    /** Height of the tilt drum's middle, where the head nods. */
    drum: number;

    /** Diameter of the drum. */
    drumDiameter: number;

    /** The drum's size across the camera. */
    drumWidth: number;

    /** Height of the plate's top, where the camera stands. */
    plate: number;

    /** Thickness of the plate. */
    thickness: number;
  }

  /** The bar an operator turns the head by. */
  export interface IHandle {
    /** Diameter of the rod, in column diameters. */
    rod: number;

    /** Diameter of the sleeve, in column diameters. */
    sleeve: number;

    /** Where the sleeve begins, of the rod's length. */
    sleeveFrom: number;

    /** How far the handle falls to its end, in column diameters. */
    fall: number;

    /** How far its root runs in under the camera's plate, of its length. */
    root: number;

    /** How far in from the camera's side at `+X` it runs, in column diameters. */
    inset: number;
  }

  /** A lens, of its own diameter and length. */
  export interface ILens {
    /** Diameter of the barrel. */
    barrel: number;

    /** Diameter of the front glass. */
    glass: number;

    /** Thickness of the front glass. */
    glassThickness: number;

    /** Length of the hood at the front. */
    hood: number;

    /** Where the focus ring begins before the camera. */
    ring: number;

    /** Length of the focus ring. */
    ringLength: number;

    /** Outer diameter of the focus ring. */
    ringWidth: number;

    /** The room between the ring and the barrel it turns on. */
    clear: number;

    /** The tab on the focus ring. */
    tab: ITab;
  }

  /** A focus ring's tab, let into the ring by its own bevel. */
  export interface ITab {
    /** Its width and height, of the lens's diameter. */
    width: number;

    /** Its length, of the ring's. */
    length: number;

    /** Its bevel, of the lens's diameter. */
    edge: number;
  }

  /** A viewfinder over the camera's back. */
  export interface IFinder {
    /** Its middle to the right of the camera's, of the camera's width. */
    aside: number;

    /** Its middle behind the camera's, of the camera's depth. */
    behind: number;
    width: number;
    height: number;
    depth: number;
  }

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = PRODUCTION_BUILD;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    PRODUCTION_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { clapperboard: {}, boomPole: {}, tripodCameraRig: {} };

  /** One size of each kind; an estimate. */
  export const REFERENCE = {
    clapperboard: {
      width: 0.28,
      height: 0.22,
      thickness: 0.008,
      stickHeight: 0.035,
      clapTravel: 60,
      mass: 0.35,
    },
    boomPole: {
      diameter: 0.035,
      outerLength: 1.2,
      innerDiameter: 0.028,
      innerLength: 1.1,
      extension: 0.9,
      micDiameter: 0.05,
      micLength: 0.2,
      mass: 1.1,
    },
    tripodCameraRig: {
      headHeight: 1.25,
      spread: 0.9,
      legDiameter: 0.03,
      columnDiameter: 0.06,
      cameraWidth: 0.16,
      cameraHeight: 0.16,
      cameraDepth: 0.3,
      lensDiameter: 0.11,
      lensLength: 0.18,
      handleLength: 0.35,
      panTravel: 180,
      tiltDown: 45,
      tiltUp: 60,
      focusTravel: 135,
      mass: 7,
    },
  } as const satisfies Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  >;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      clapperboard: true,
      boomPole: true,
      tripodCameraRig: true,
    }),
  } as const;
}
