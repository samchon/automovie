import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { CAMERA_STAND_UNITS } from "../../../internal/camera-stand/CAMERA_STAND_UNITS";
import { createCameraStandArchetype } from "../../../internal/camera-stand/createCameraStandArchetype";

/** Declares a phone or camera tripod, plain or with a ring light. */
export namespace AutoMovieArchetypeCameraStand {
  /**
   * Declare a tripod resting at height zero, its plate facing `+Z`.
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
    return createCameraStandArchetype(params, seed);
  }

  /** The plain tripod, or the one with a ring light round the plate. */
  export type Kind = "tripod" | "ringLightStand";

  /**
   * - `mountSocket`: the seat of the camera or phone on the plate.
   * - `lensTarget`: the gaze point at the front of the plate, facing `+Z`.
   * - `heightCollar`: the grip on the column's sleeve.
   * - `powerSwitch`: the button on the collar.
   * - `height`, `pan`, `tilt`: the column slider and head joints.
   */
  export type Affordance =
    | "mountSocket"
    | "lensTarget"
    | "heightCollar"
    | "powerSwitch"
    | "height"
    | "pan"
    | "tilt";

  /** Sizes in metres and the mass in kilograms. */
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
    | "switchDiameter"
    | "switchTravel"
    | "ringDiameter"
    | "ringThickness"
    | "mass";

  /** Source location, optional scene ID, the kind and its dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    id?: string;
    kind: Kind;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CAMERA_STAND_UNITS;

  /** No dimension is sampled; every one is authored. */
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
    switchDiameter: 0.015,
    switchTravel: 0.001,
    mass: 1.2,
  } as const;

  /** One authored layout of each kind, in metres and kilograms; not measured. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    tripod: layout,
    ringLightStand: {
      ...layout,
      ringDiameter: 0.32,
      ringThickness: 0.035,
      mass: 1.6,
    },
  };
}
