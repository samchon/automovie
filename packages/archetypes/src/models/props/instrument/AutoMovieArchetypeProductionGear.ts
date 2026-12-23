import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createProductionGearArchetype } from "../../../internal/production-gear/createProductionGearArchetype";
import { PRODUCTION_UNITS } from "../../../internal/production-gear/PRODUCTION_UNITS";

/** Declares the equipment of a film crew: slate, boom pole and camera rig. */
export namespace AutoMovieArchetypeProductionGear {
  /**
   * Declare a slate standing on height zero, a boom pole lying along `+X`, or a
   * camera rig with its lens toward `+Z`.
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
    return createProductionGearArchetype(params, seed);
  }

  /** A clapperboard, a boom pole or a tripod camera rig. */
  export type Kind = "clapperboard" | "boomPole" | "tripodCameraRig";

  /**
   * - Clapperboard: `slateGrip`, `stickGrip` and the `hinge` of its clap stick.
   * - Boom pole: `lowerGrip`, `upperGrip`, `micCapsule` and the `extension`
   *   slider.
   * - Camera rig: `panHandle`, `viewfinder`, the `pan`, `tilt` and `focusRing`
   *   joints, and `focusGrip`, the finger grip round the focus ring from below,
   *   clear of the tab on its top. It turns with the ring.
   */
  export type Affordance =
    | "slateGrip"
    | "stickGrip"
    | "hinge"
    | "lowerGrip"
    | "upperGrip"
    | "micCapsule"
    | "extension"
    | "panHandle"
    | "viewfinder"
    | "pan"
    | "tilt"
    | "focusRing"
    | "focusGrip";

  /**
   * Sizes in metres, each joint's limits in degrees and the mass in kilograms.
   * `headHeight` is where the legs meet; the camera stands two column diameters
   * above it.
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
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    id?: string;
    kind: Kind;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    PRODUCTION_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { clapperboard: {}, boomPole: {}, tripodCameraRig: {} };

  /** One authored size of each kind; not measured. */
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
}
