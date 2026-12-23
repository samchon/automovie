import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createClinicalMedicalArchetype } from "../../../internal/clinical-medical/createClinicalMedicalArchetype";
import { CLINICAL_UNITS } from "../../../internal/clinical-medical/CLINICAL_UNITS";

/** Declares the equipment of a clinical examination and first aid. */
export namespace AutoMovieArchetypeClinicalMedical {
  /**
   * Declare a stethoscope, syringe, needle cap, thermometer, bandage roll or
   * stretcher lying on height zero.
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
    return createClinicalMedicalArchetype(params, seed);
  }

  /** The kind of equipment. A syringe comes without its needle cap. */
  export type Kind =
    | "stethoscope"
    | "syringe"
    | "needleCap"
    | "medicalThermometer"
    | "bandageRoll"
    | "stretcher";

  /**
   * - Stethoscope: `chestpiece`, the face of the diaphragm; `chestGrip`, the
   *   neck above it that the fingers hold; `leftEarpiece`, `rightEarpiece`,
   *   `neckDrape`.
   * - Syringe: `barrelGrip`, `flange`, `needleTip`, `capSeat` on the hub, and the
   *   `plunger` slider with `plungerPad`, the thumb rest's outer face that moves
   *   with it.
   * - Needle cap: `grip` and `seat`, the rim of its open end. The cap is on when
   *   its `seat` coincides with the syringe's `capSeat`.
   * - Thermometer: `grip`, `probeTip`, `display`, the `button` and its top
   *   `buttonPad`, which moves with it.
   * - Bandage roll: `rollCore`, `tailEnd`.
   * - Stretcher: `leftHeadHandle`, `rightHeadHandle`, `leftFootHandle`,
   *   `rightFootHandle`, `bedSurface`.
   */
  export type Affordance =
    | "chestpiece"
    | "chestGrip"
    | "leftEarpiece"
    | "rightEarpiece"
    | "neckDrape"
    | "barrelGrip"
    | "flange"
    | "needleTip"
    | "capSeat"
    | "seat"
    | "plunger"
    | "plungerPad"
    | "grip"
    | "probeTip"
    | "display"
    | "button"
    | "buttonPad"
    | "rollCore"
    | "tailEnd"
    | "leftHeadHandle"
    | "rightHeadHandle"
    | "leftFootHandle"
    | "rightFootHandle"
    | "bedSurface";

  /**
   * Sizes and travels in metres and the mass in kilograms. A needle cap takes the
   * `barrelDiameter` and `needleLength` of the syringe it fits.
   */
  export type Dimension =
    | "chestDiameter"
    | "chestThickness"
    | "tubeDiameter"
    | "stemLength"
    | "armLength"
    | "earSpread"
    | "earDiameter"
    | "barrelLength"
    | "barrelDiameter"
    | "flangeDiameter"
    | "needleLength"
    | "needleDiameter"
    | "capLength"
    | "stroke"
    | "length"
    | "width"
    | "thickness"
    | "probeLength"
    | "probeDiameter"
    | "buttonSize"
    | "travel"
    | "diameter"
    | "coreDiameter"
    | "tailLength"
    | "tailThickness"
    | "poleDiameter"
    | "handleLength"
    | "footHeight"
    | "mass";

  /** Source location, optional scene ID, the kind and its dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    id?: string;
    kind: Kind;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CLINICAL_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = {
    stethoscope: {},
    syringe: {},
    needleCap: {},
    medicalThermometer: {},
    bandageRoll: {},
    stretcher: {},
  };

  /** One authored size of each kind, in metres and kilograms; not measured. */
  export const REFERENCE = {
    stethoscope: {
      chestDiameter: 0.046,
      chestThickness: 0.02,
      tubeDiameter: 0.01,
      stemLength: 0.5,
      armLength: 0.25,
      earSpread: 0.14,
      earDiameter: 0.014,
      mass: 0.15,
    },
    syringe: {
      barrelLength: 0.07,
      barrelDiameter: 0.016,
      flangeDiameter: 0.03,
      needleLength: 0.025,
      needleDiameter: 0.0008,
      stroke: 0.05,
      mass: 0.011,
    },
    needleCap: {
      barrelDiameter: 0.016,
      needleLength: 0.025,
      capLength: 0.036,
      mass: 0.001,
    },
    medicalThermometer: {
      length: 0.11,
      width: 0.018,
      thickness: 0.011,
      probeLength: 0.025,
      probeDiameter: 0.003,
      buttonSize: 0.008,
      travel: 0.0008,
      mass: 0.015,
    },
    bandageRoll: {
      diameter: 0.06,
      coreDiameter: 0.012,
      width: 0.075,
      tailLength: 0.08,
      tailThickness: 0.001,
      mass: 0.04,
    },
    stretcher: {
      length: 1.9,
      width: 0.55,
      poleDiameter: 0.035,
      handleLength: 0.18,
      thickness: 0.006,
      footHeight: 0.08,
      mass: 7,
    },
  } as const satisfies Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  >;
}
