import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareGraterPart } from "../../../internal/household-parts/declareGraterPart";
import { declarePeelerPart } from "../../../internal/household-parts/declarePeelerPart";
import { declareRollingPinPart } from "../../../internal/household-parts/declareRollingPinPart";
import { declareSpatulaPart } from "../../../internal/household-parts/declareSpatulaPart";
import { declareTongsPart } from "../../../internal/household-parts/declareTongsPart";
import { declareWhiskPart } from "../../../internal/household-parts/declareWhiskPart";
import { KITCHEN_UTENSIL_COLORS } from "../../../internal/kitchen-utensil/KITCHEN_UTENSIL_COLORS";
import { KITCHEN_UTENSIL_DRESSES } from "../../../internal/kitchen-utensil/KITCHEN_UTENSIL_DRESSES";
import { KITCHEN_UTENSIL_REFERENCE } from "../../../internal/kitchen-utensil/KITCHEN_UTENSIL_REFERENCE";
import { KITCHEN_UTENSIL_UNITS } from "../../../internal/kitchen-utensil/KITCHEN_UTENSIL_UNITS";
import { createGrater } from "../../../internal/kitchen-utensil/createGrater";
import { createPeeler } from "../../../internal/kitchen-utensil/createPeeler";
import { createRollingPin } from "../../../internal/kitchen-utensil/createRollingPin";
import { createSpatula } from "../../../internal/kitchen-utensil/createSpatula";
import { createTongs } from "../../../internal/kitchen-utensil/createTongs";
import { createWhisk } from "../../../internal/kitchen-utensil/createWhisk";
import { detailKitchenUtensil } from "../../../internal/kitchen-utensil/detailKitchenUtensil";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a peeler, a grater, a rolling pin, a spatula, a whisk and tongs. */
export namespace AutoMovieArchetypeKitchenUtensil {
  /**
   * Declare a kitchen utensil resting on the floor at Y zero.
   *
   * The `peeler`, `spatula`, `whisk` and `tongs` lie along `+Z`, the handle
   * end toward the origin; the `rollingPin` lies along `X`, its left handle
   * toward `+X`; the `grater` stands on its open base. The peeler's blade is
   * fixed between its arms unless `swivel` is stated, and the tongs' arms state no
   * spring force.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeKitchenUtensil.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeKitchenUtensil.Affordance,
    AutoMovieArchetypeKitchenUtensil.Dimension
  > {
    const { kind } = params;
    // A handle whose author states its turning keeps that outline.
    const rows = KITCHEN_UTENSIL_DRESSES[params.kind === "rollingPin" && params.handle
      ? "turnedPin"
      : kind];
    return dressModel(createKind(params, seed), detail, rows, () =>
      detailKitchenUtensil(kind),
    );
  }

  /**
   * The six kinds of utensil:
   *
   * - `peeler`: a Y-shaped peeler.
   * - `grater`: a box grater.
   * - `rollingPin`: a pin with a handle at each end.
   * - `spatula`: a slotted turner.
   * - `whisk`: a balloon whisk.
   * - `tongs`: a pair of spring tongs.
   */
  export type Kind =
    | "peeler"
    | "grater"
    | "rollingPin"
    | "spatula"
    | "whisk"
    | "tongs";

  /**
   * Places and controls:
   *
   * - `grip`: the handle of a peeler, spatula, whisk or the arms of tongs.
   * - `bladeEdge`: the peeler's blade; `swivel`: its turn on the ends of the arms.
   * - `grip`, `grateFace`, `rest`: the grater's handle, perforated face
   *   and open foot.
   * - `leftGrip`, `rightGrip`, `barrel`: the rolling pin; `roll`: its barrel,
   *   which turns on the rod between the handles without an end.
   * - `workingFace`: the spatula's blade or the whisk's crown.
   * - `leftArm`, `rightArm`: the tongs' arms. The left one closes to where the
   *   tips meet and the right one follows it.
   * - `leftTip`, `rightTip`: the gripping faces, which move with their arms.
   * - `tips`: the span between the open tips.
   */
  export type Affordance =
    | "grip"
    | "bladeEdge"
    | "swivel"
    | "grateFace"
    | "rest"
    | "leftGrip"
    | "rightGrip"
    | "barrel"
    | "roll"
    | "workingFace"
    | "leftArm"
    | "rightArm"
    | "leftTip"
    | "rightTip"
    | "tips";

  /** The peeler's measurements, metres except `mass` in kilograms. */
  export type PeelerDimension =
    | "handleLength"
    | "handleDiameter"
    | "headLength"
    | "headWidth"
    | "bladeDepth"
    | "mass";

  /**
   * What an author may state of a peeler, in metres: `armDiameter` (0.36 of the
   * handle's), `bladeThickness` (0.08 of `bladeDepth`), `slotWidth`, the
   * slot's size along the blade's depth (0.3 of it), `slotLength`, its size along
   * the edge (0.8 of `headWidth`), `bendPlace`, how far from the handle the arms run
   * straight (0.55 of `headLength`), `endLength`, over which the handle rounds off
   * at the head (0.25 of its diameter), and `swivel`, the degrees the blade turns to
   * either side about its length. Without that the blade is fixed.
   */
  export type PeelerOpenDimension =
    | "armDiameter"
    | "bladeThickness"
    | "slotWidth"
    | "slotLength"
    | "bendPlace"
    | "endLength"
    | "swivel";

  /** The grater's measurements, metres except `mass` in kilograms. */
  export type GraterDimension =
    | "width"
    | "depth"
    | "height"
    | "wallThickness"
    | "holeWidth"
    | "holeHeight"
    | "handleRise"
    | "handleDiameter"
    | "mass";

  /**
   * What an author may state of a grater, in metres: `toothRise`, how far a tooth
   * stands out of the face (0.2 of `holeHeight`), `toothWidth` (0.8 of
   * `holeWidth`), and `gripRoom`, the least room for fingers under the top
   * handle, which is not checked when left out.
   */
  export type GraterOpenDimension = "toothRise" | "toothWidth" | "gripRoom";

  /** The rolling pin's measurements, metres except `mass` in kilograms. */
  export type RollingPinDimension =
    | "barrelLength"
    | "barrelDiameter"
    | "handleLength"
    | "handleDiameter"
    | "mass";

  /**
   * What an author may state of a rolling pin, in metres: `rodDiameter`, the rod
   * its barrel rolls on (0.35 of the handles' diameter).
   */
  export type RollingPinOpenDimension = "rodDiameter";

  /** The spatula's measurements, metres except `mass` in kilograms. */
  export type SpatulaDimension =
    | "handleLength"
    | "handleWidth"
    | "handleThickness"
    | "neckLength"
    | "bladeLength"
    | "bladeWidth"
    | "bladeThickness"
    | "mass";
  /**
   * What an author may state of a spatula, in metres: `neckDiameter` (0.7 of
   * `handleThickness`), `slotWidth`, each slot's size across the blade (0.06 of
   * `bladeWidth`), `slotLength` (half of `bladeLength`), `bladeRoot`, the blade's
   * width at the neck (0.55 of `bladeWidth`), and `shoulderLength`, how far from
   * there it widens (0.3 of `bladeLength`).
   */
  export type SpatulaOpenDimension =
    | "neckDiameter"
    | "slotWidth"
    | "slotLength"
    | "bladeRoot"
    | "shoulderLength";

  /** The whisk's measurements, metres except `mass` in kilograms. */
  export type WhiskDimension =
    | "handleLength"
    | "handleDiameter"
    | "headLength"
    | "headWidth"
    | "wireDiameter"
    | "mass";

  /**
   * What an author may state of a whisk, in metres: `rootWidth`, the diameter of
   * the ring in which its wires leave the handle (0.6 of `handleDiameter`).
   */
  export type WhiskOpenDimension = "rootWidth";

  /** The tongs' measurements, metres except `mass` in kilograms. */
  export type TongsDimension =
    | "armLength"
    | "armWidth"
    | "armThickness"
    | "openWidth"
    | "mass";

  /**
   * What an author may state of tongs, in metres: `tipLength` (0.06 of
   * `armLength`), `tipThickness` (three times `armThickness`), `tipHeight`
   * (`armWidth`) and `bendWidth`, the width across the bend that joins the arms
   * (`armWidth`).
   */
  export type TongsOpenDimension =
    | "tipLength"
    | "tipThickness"
    | "tipHeight"
    | "bendWidth";

  /**
   * Every measurement of any kind:
   *
   * - `handleLength`, `handleDiameter`, `handleWidth`, `handleThickness`,
   *   `handleRise`: handles.
   * - `headLength`, `headWidth`, `bladeDepth`: a peeler's head or a whisk's
   *   loops.
   * - `width`, `depth`, `height`, `wallThickness`: the grater's sheet.
   * - `holeWidth`, `holeHeight`: its openings.
   * - `barrelLength`, `barrelDiameter`: the rolling barrel.
   * - `neckLength`, `bladeLength`, `bladeWidth`, `bladeThickness`: the turner.
   * - `wireDiameter`: the whisk's wire.
   * - `armLength`, `armWidth`, `armThickness`, `openWidth`: the tongs.
   * - `mass`: the whole utensil.
   * - `armDiameter`, `slotWidth`, `slotLength`, `bendPlace`, `endLength`, `swivel`,
   *   `toothRise`,
   *   `toothWidth`, `gripRoom`, `rodDiameter`, `neckDiameter`, `bladeRoot`,
   *   `shoulderLength`, `rootWidth`, `tipLength`, `tipThickness`, `tipHeight`, `bendWidth`:
   *   the open sizes, which follow the others unless the author states them.
   */
  export type Dimension =
    | PeelerDimension
    | PeelerOpenDimension
    | GraterDimension
    | GraterOpenDimension
    | RollingPinDimension
    | RollingPinOpenDimension
    | SpatulaDimension
    | SpatulaOpenDimension
    | WhiskDimension
    | WhiskOpenDimension
    | TongsDimension
    | TongsOpenDimension;

  function createKind(
    params: AutoMovieArchetypeKitchenUtensil.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeKitchenUtensil.Affordance,
    AutoMovieArchetypeKitchenUtensil.Dimension
  > {
    switch (params.kind) {
      case "peeler":
        return createPeeler(params, seed);
      case "grater":
        return createGrater(params, seed);
      case "rollingPin":
        return createRollingPin(params, seed);
      case "spatula":
        return createSpatula(params, seed);
      case "whisk":
        return createWhisk(params, seed);
      case "tongs":
        return createTongs(params, seed);
    }
  }

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    KITCHEN_UTENSIL_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = {
    peeler: {},
    grater: {},
    rollingPin: {},
    spatula: {},
    whisk: {},
    tongs: {},
  };

  /** One layout of each kind. Its sizes are estimates. */
  export interface IReference {
    /** The peeler. */
    readonly peeler: Readonly<Record<PeelerDimension, number>>;

    /** The grater. */
    readonly grater: Readonly<Record<GraterDimension, number>>;

    /** The rolling pin. */
    readonly rollingPin: Readonly<Record<RollingPinDimension, number>>;

    /** The spatula. */
    readonly spatula: Readonly<Record<SpatulaDimension, number>>;

    /** The whisk. */
    readonly whisk: Readonly<Record<WhiskDimension, number>>;

    /** The pair of tongs. */
    readonly tongs: Readonly<Record<TongsDimension, number>>;
  }

  /**
   * One layout of each kind, for display and for callers without a measured
   * specimen. Its sizes are estimates. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: IReference = KITCHEN_UTENSIL_REFERENCE;

  /** What of a utensil has a colour of its own. */
  export type Colored = keyof typeof KITCHEN_UTENSIL_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = KITCHEN_UTENSIL_COLORS;

  /** One row of a turned handle. */
  export interface ITurning {
    /** Its place, of the handle's length from the barrel. */
    at: number;

    /** Its radius, of the handle's widest. */
    radius: number;
  }

  /** Source position and optional scene ID of any kind. */
  export interface IShared {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `kitchenUtensil`. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The peeler's parameters. */
  export interface IPeelerParams
    extends
      IShared,
      Record<PeelerDimension, number>,
      Partial<Record<PeelerOpenDimension, number>> {
    /** Selects the peeler. */
    kind: "peeler";
  }

  /** The grater's parameters. */
  export interface IGraterParams
    extends
      IShared,
      Record<GraterDimension, number>,
      Partial<Record<GraterOpenDimension, number>> {
    /** Selects the grater. */
    kind: "grater";
    /**
     * Columns of openings across the face, `tooth0` and on from `-X`.
     *
     * @type uint32
     * @minimum 1
     * @default 3
     */
    columns?: number;
    /**
     * Openings in each column.
     *
     * @type uint32
     * @minimum 1
     * @default 5
     */
    rows?: number;
  }

  /** The rolling pin's parameters. */
  export interface IRollingPinParams
    extends
      IShared,
      Record<RollingPinDimension, number>,
      Partial<Record<RollingPinOpenDimension, number>> {
    /** Selects the rolling pin. */
    kind: "rollingPin";

    /**
     * Each handle's turned outline from the barrel to its end, at least two rows.
     * Left out, it narrows to 0.6 of its width at both ends.
     */
    handle?: readonly ITurning[];
  }

  /** The spatula's parameters. */
  export interface ISpatulaParams
    extends
      IShared,
      Record<SpatulaDimension, number>,
      Partial<Record<SpatulaOpenDimension, number>> {
    /** Selects the spatula. */
    kind: "spatula";
    /**
     * Slots through the blade.
     *
     * @default 3
     */
    slots?: number;
  }

  /** The whisk's parameters. */
  export interface IWhiskParams
    extends
      IShared,
      Record<WhiskDimension, number>,
      Partial<Record<WhiskOpenDimension, number>> {
    /** Selects the whisk. */
    kind: "whisk";
    /**
     * Wire loops of the head.
     *
     * @default 6
     */
    loops?: number;
  }

  /** The tongs' parameters. */
  export interface ITongsParams
    extends
      IShared,
      Record<TongsDimension, number>,
      Partial<Record<TongsOpenDimension, number>> {
    /** Selects the tongs. */
    kind: "tongs";
  }

  /** Any kind's parameters. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & (
    | IPeelerParams
    | IGraterParams
    | IRollingPinParams
    | ISpatulaParams
    | IWhiskParams
    | ITongsParams
  );

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      peeler: true,
      grater: true,
      rollingPin: true,
      spatula: true,
      whisk: true,
      tongs: true,
    }),
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Colors and mass of any kind. */
  export interface ISharedPartParams {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass, kilograms. Absent, the utensil of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** What differs from the peeler of {@link REFERENCE}. */
  export interface IPeelerPartParams
    extends
      ISharedPartParams,
      Readonly<
        Partial<
          Record<Exclude<PeelerDimension | PeelerOpenDimension, "mass" | "swivel">, PartMeasure>
        >
      > {
    /** Selects the peeler, also when absent. */
    readonly kind?: "peeler";

    /** How far the blade turns to either side about its length, degrees. Absent, it is fixed. */
    readonly swivel?: number;
  }

  /** What differs from the grater of {@link REFERENCE}. */
  export interface IGraterPartParams
    extends
      ISharedPartParams,
      Readonly<
        Partial<Record<Exclude<GraterDimension, "mass"> | "toothRise" | "toothWidth", PartMeasure>>
      > {
    /** Selects the grater. */
    readonly kind: "grater";

    /**
     * Columns of openings across the face; 3 when absent.
     *
     * @type uint32
     * @minimum 1
     */
    readonly columns?: number;

    /**
     * Openings in each column; 5 when absent.
     *
     * @type uint32
     * @minimum 1
     */
    readonly rows?: number;
  }

  /** What differs from the rolling pin of {@link REFERENCE}. */
  export interface IRollingPinPartParams
    extends
      ISharedPartParams,
      Readonly<
        Partial<
          Record<Exclude<RollingPinDimension, "mass"> | RollingPinOpenDimension, PartMeasure>
        >
      > {
    /** Selects the rolling pin. */
    readonly kind: "rollingPin";

    /**
     * Each handle's turned outline from the barrel to its end. Absent, it narrows to 0.6 of its
     * width at both ends.
     */
    readonly handle?: readonly [ITurning, ITurning, ...ITurning[]];
  }

  /** What differs from the spatula of {@link REFERENCE}. */
  export interface ISpatulaPartParams
    extends
      ISharedPartParams,
      Readonly<
        Partial<Record<Exclude<SpatulaDimension, "mass"> | SpatulaOpenDimension, PartMeasure>>
      > {
    /** Selects the spatula. */
    readonly kind: "spatula";

    /**
     * Slots through the blade; 3 when absent.
     *
     * @type uint32
     */
    readonly slots?: number;
  }

  /** What differs from the whisk of {@link REFERENCE}. */
  export interface IWhiskPartParams
    extends
      ISharedPartParams,
      Readonly<
        Partial<Record<Exclude<WhiskDimension, "mass"> | WhiskOpenDimension, PartMeasure>>
      > {
    /** Selects the whisk. */
    readonly kind: "whisk";

    /**
     * Wire loops of the head; 6 when absent.
     *
     * @type uint32
     * @minimum 1
     */
    readonly loops?: number;
  }

  /** What differs from the tongs of {@link REFERENCE}. */
  export interface ITongsPartParams
    extends
      ISharedPartParams,
      Readonly<
        Partial<Record<Exclude<TongsDimension, "mass"> | TongsOpenDimension, PartMeasure>>
      > {
    /** Selects the tongs. */
    readonly kind: "tongs";
  }

  /** What any kind is made of as a part. */
  export type IPartParams =
    | IPeelerPartParams
    | IGraterPartParams
    | IRollingPinPartParams
    | ISpatulaPartParams
    | IWhiskPartParams
    | ITongsPartParams;

  /**
   * Declare a utensil that rests on the origin.
   *
   * Peeler, spatula, whisk and tongs lie along `+Z` from the end that a hand holds, the rolling
   * pin lies along `X` with its left handle toward `+X`, and the grater stands.
   *
   * - `peeler`: `grip` and `bladeEdge`, which turns with the control `swivel` where it is stated.
   * - `grater`: `grip`, `grateFace` and `rest`.
   * - `rollingPin`: `leftGrip`, `rightGrip` and `barrel`, whose turn is `roll`. It rolls on the
   *   band `barrel`.
   * - `spatula`, `whisk`: `grip` and `workingFace`.
   * - `tongs`: `grip`, `leftTip`, `rightTip` and `tips`, the way between them. `leftArm` closes
   *   until the tips meet, and `rightArm` follows.
   *
   * @param params The kind and what differs from {@link REFERENCE}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    switch (params.kind) {
      case undefined:
      case "peeler":
        return declarePeelerPart(params, REFERENCE.peeler);
      case "grater":
        return declareGraterPart(params, REFERENCE.grater);
      case "rollingPin":
        return declareRollingPinPart(params, REFERENCE.rollingPin);
      case "spatula":
        return declareSpatulaPart(params, REFERENCE.spatula);
      case "whisk":
        return declareWhiskPart(params, REFERENCE.whisk);
      case "tongs":
        return declareTongsPart(params, REFERENCE.tongs);
    }
  }
}
