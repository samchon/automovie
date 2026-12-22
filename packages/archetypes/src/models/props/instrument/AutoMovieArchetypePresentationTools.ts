import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createPresentationToolsArchetype } from "../../../internal/presentation-tools/createPresentationToolsArchetype";
import { PRESENTATION_UNITS } from "../../../internal/presentation-tools/PRESENTATION_UNITS";

/** Declares the hand tools of a presentation at a whiteboard or screen. */
export namespace AutoMovieArchetypePresentationTools {
  /**
   * Declare a marker, eraser or laser pointer lying on height zero.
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
    return createPresentationToolsArchetype(params, seed);
  }

  /** A whiteboard marker, a board eraser or a laser pointer. */
  export type Kind = "whiteboardMarker" | "boardEraser" | "laserPointer";

  /**
   * - Marker: `grip`, `tip`, `capGrip`, and the `cap` slider that pulls the cap
   *   off along `+X`.
   * - Eraser: `grip`, `feltFace`.
   * - Laser pointer: `grip`, `emitterAxis`, and the `thumbButton` button.
   */
  export type Affordance =
    | "grip"
    | "tip"
    | "capGrip"
    | "cap"
    | "feltFace"
    | "emitterAxis"
    | "thumbButton";

  /** Sizes and button travel in metres and the mass in kilograms. */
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
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    id?: string;
    kind: Kind;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    PRESENTATION_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { whiteboardMarker: {}, boardEraser: {}, laserPointer: {} };

  /** One authored size of each kind, in metres and kilograms; not measured. */
  export const REFERENCE = {
    whiteboardMarker: {
      length: 0.11,
      diameter: 0.018,
      tipLength: 0.008,
      capLength: 0.03,
      mass: 0.02,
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
}
