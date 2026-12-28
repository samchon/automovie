import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareBoardEraserPart } from "../../../internal/device-forms/declareBoardEraserPart";
import { declareLaserPointerPart } from "../../../internal/device-forms/declareLaserPointerPart";
import { declareMarkerCapPart } from "../../../internal/device-forms/declareMarkerCapPart";
import { declareMarkerPart } from "../../../internal/device-forms/declareMarkerPart";
import { PRESENTATION_BUILD } from "../../../internal/presentation-tools/PRESENTATION_BUILD";
import { PRESENTATION_COLORS } from "../../../internal/presentation-tools/PRESENTATION_COLORS";
import { PRESENTATION_UNITS } from "../../../internal/presentation-tools/PRESENTATION_UNITS";
import { createPresentationToolsArchetype } from "../../../internal/presentation-tools/createPresentationToolsArchetype";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares the hand tools of a presentation at a whiteboard or screen. */
export namespace AutoMovieArchetypePresentationTools {
  /**
   * Declare a marker, marker cap, eraser or laser pointer lying on height zero.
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
      createPresentationToolsArchetype(own, seed),
      detail,
      PROP_DETAILS.presentation,
    );
  }

  /**
   * One of the tools as a composable part, at the sizes of {@link REFERENCE} where the author
   * states no other.
   *
   * The places have the names of {@link Affordance}. The seats of a marker and of its cap are
   * ports as well, so a cap is on when its `seat` is fixed to one of the marker's. A reference
   * mass holds for the reference sizes, and any other tool weighs by its matter unless `kg`
   * states it.
   */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    const build: IBuild = { ...BUILD, ...params.build };
    switch (params.kind) {
      case "whiteboardMarker":
        return declareMarkerPart(params, REFERENCE.whiteboardMarker, build);
      case "whiteboardMarkerCap":
        return declareMarkerCapPart(params, REFERENCE.whiteboardMarkerCap, build);
      case "boardEraser":
        return declareBoardEraserPart(params, REFERENCE.boardEraser, build);
      case "laserPointer":
        return declareLaserPointerPart(params, REFERENCE.laserPointer, build);
    }
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The kind and what differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kind: Kind;
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole tool, kilograms. */
    readonly kg?: number;
  }

  /**
   * A whiteboard marker without its cap, the cap, a board eraser or a laser
   * pointer.
   */
  export type Kind =
    | "whiteboardMarker"
    | "whiteboardMarkerCap"
    | "boardEraser"
    | "laserPointer";

  /**
   * - Marker: `grip`, `tip`, and `frontSeat` and `rearSeat`, where the cap goes on
   *   over the tip or over the other end.
   * - Marker cap: `grip` and `seat`, the rim of its open end. The cap is on when
   *   its `seat` coincides with a seat of the marker.
   * - Eraser: `grip`, `feltFace`.
   * - Laser pointer: `grip`, `emitterAxis`, the `thumbButton` button and its
   *   top `thumbButtonPush`, which moves with it.
   */
  export type Affordance =
    | "grip"
    | "tip"
    | "frontSeat"
    | "rearSeat"
    | "seat"
    | "feltFace"
    | "emitterAxis"
    | "thumbButton"
    | "thumbButtonPush";

  /**
   * Sizes and button travel in metres and the mass in kilograms. A cap takes the
   * `diameter` and `tipLength` of the marker it fits.
   */
  export type Dimension =
    | "length"
    | "diameter"
    | "tipLength"
    | "capLength"
    | "width"
    | "bodyHeight"
    | "feltThickness"
    | "buttonDiameter"
    | "buttonTravel"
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

  /** How the tools are made. Each kind reads its own rows. */
  export interface IBuild {
    /**
     * A marker's plug and neck, of its diameter. A cap reads it too, since it goes
     * on over either.
     */
    plug: number;

    /** The neck's part of the tip's length; the felt nib has the rest. */
    neck: number;

    /** The nib at the neck, of the marker's diameter. */
    nibBase: number;

    /** The nib's writing end, of the marker's diameter. */
    nibEnd: number;

    /** A cap's bore, of its diameter. */
    bore: number;

    /** The cap's closed end, of its diameter. */
    capEnd: number;

    /** The round of an eraser's corners, of its width. */
    corner: number;

    /** The cut of the ridge's edges, of the body's height. */
    edge: number;

    /** The flat plate over the felt, of the body's height; the ridge has the rest. */
    backing: number;

    /** The ridge for the hand, of the eraser's length and width. */
    ridge: IRidge;

    /** The pointer's open nose, of its diameter. */
    nose: number;

    /** The lens set back in the nose, of the diameter and of the nose's length. */
    lens: ILens;

    /** The thumb button's place before the middle, of the pointer's length. */
    button: number;

    /** The thumb button's key. */
    key: IKey;
  }

  /** The ridge on an eraser's back. */
  export interface IRidge {
    length: number;
    width: number;
  }

  /** The lens in a pointer's nose. */
  export interface ILens {
    diameter: number;
    length: number;
  }

  /** The key under a pointer's thumb. */
  export interface IKey {
    /** How far it stands out of the body while it is up, of its travel. */
    proud: number;

    /** How deep its foot stands in the body while it is up, of the radius. */
    foot: number;
  }

  /** What of the tools has a colour of its own. */
  export type Colored = keyof typeof PRESENTATION_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = PRESENTATION_COLORS;

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = PRESENTATION_BUILD;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    PRESENTATION_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = {
    whiteboardMarker: {},
    whiteboardMarkerCap: {},
    boardEraser: {},
    laserPointer: {},
  };

  /** One size of each kind, in metres and kilograms; an estimate. */
  export const REFERENCE = {
    whiteboardMarker: {
      length: 0.11,
      diameter: 0.018,
      tipLength: 0.008,
      mass: 0.016,
    },
    whiteboardMarkerCap: {
      diameter: 0.018,
      tipLength: 0.008,
      capLength: 0.03,
      mass: 0.004,
    },
    boardEraser: {
      length: 0.14,
      width: 0.055,
      bodyHeight: 0.025,
      feltThickness: 0.01,
      mass: 0.08,
    },
    laserPointer: {
      length: 0.13,
      diameter: 0.014,
      buttonDiameter: 0.007,
      buttonTravel: 0.001,
      mass: 0.05,
    },
  } as const satisfies Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  >;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      whiteboardMarker: true,
      whiteboardMarkerCap: true,
      boardEraser: true,
      laserPointer: true,
    }),
  } as const;
}
