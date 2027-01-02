import { FIRE_TORCH_REFERENCE } from "../../internal/templates/fire-torch/hand-prop-parts/FIRE_TORCH_REFERENCE";
import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareFireTorchPart } from "../../internal/templates/fire-torch/hand-prop-parts/declareFireTorchPart";

import { LIGHT_COLORS } from "../../internal/templates/fire-torch/practical-lighting/LIGHT_COLORS";

export namespace AutoMovieArchetypeFireTorch {
  /** Detail level shared by this template's authored parameter records. */
  interface IDetailOptions {
    readonly detail?: "low" | "high";
  }
/** Dimensions of the fire torch in metres and kilograms. */
  export type Dimension = "length" | "diameter" | "headDiameter" | "headLength" | "mass";

  /** A published catalogue source or the author's own specimen. */
  export type Size = "published" | "specimen";

  /** Power `grip` on the shaft and `light` pointing up at the head. */
  export type Affordance = "grip" | "light";

  /**
   * Source location, optional scene ID, authored length and shaft and head
   * diameters in metres, and mass in kilograms.
   */
  export interface IParams extends IDetailOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `light`. */
    id?: string;

    /** Overall axial length in metres. */
    length: number;

    /** Gripped shaft diameter in metres. */
    diameter: number;

    /** Burning head diameter in metres. */
    headDiameter: number;

    /** Length of the head along the shaft in metres; its diameter when absent. */
    headLength?: number;

    /** Total torch mass in kilograms. */
    mass: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The parts that have a color of their own. */
  export type Colored = "shaft" | "head";

  /** A torch's authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> =
    LIGHT_COLORS.fireTorch;

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured torch.
   */
  export const REFERENCE: Readonly<
    Pick<IParams, "length" | "diameter" | "headDiameter" | "mass">
  > = FIRE_TORCH_REFERENCE;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE}, metres. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<"length" | "diameter" | "headDiameter" | "headLength", PartMeasure>>
    > {
    /** Mass of the torch, kilograms. Absent, that of {@link REFERENCE} or by its materials. */
    readonly kg?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a period torch standing upright on the origin along `+Y`.
   *
   * It has a shaft `grip` facing `-Z` and an upward `light` socket at the top of its head.
   *
   * @param params What differs from {@link REFERENCE}.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFireTorchPart(params);
  }
}
