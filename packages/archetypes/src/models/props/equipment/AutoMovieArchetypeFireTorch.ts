import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareFireTorchPart } from "../../../internal/hand-prop-parts/declareFireTorchPart";
import { HAND_LIGHT_DRESSES } from "../../../internal/practical-lighting/HAND_LIGHT_DRESSES";
import { LIGHT_COLORS } from "../../../internal/practical-lighting/LIGHT_COLORS";
import { createFireTorchArchetype } from "../../../internal/practical-lighting/createFireTorchArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a period scene torch with a shaft hold and an upward tip socket. */
export namespace AutoMovieArchetypeFireTorch {
  /**
   * Declare a decorative period torch upright along model `+Y`.
   *
   * The power grip faces `-Z` at mid-shaft below the burning head. An upward
   * `light` socket at the top of the head supports a separate staged emitter.
   * Use `detail: "high"` to show the tapered stave and the windings of the head.
   *
   * @param params Source location, optional scene ID and authored length,
   *   shaft diameter, head diameter and mass. The ID defaults to `light`.
   * @param seed Compiler seed for unresolved measurements.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeFireTorch.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFireTorch.Affordance,
    AutoMovieArchetypeFireTorch.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createFireTorchArchetype(own, seed),
      detail,
      HAND_LIGHT_DRESSES.fireTorch,
    );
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
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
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
  > = {
    length: 0.508,
    diameter: 0.035,
    headDiameter: 0.065,
    mass: 0.235,
  };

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
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFireTorchPart(params, REFERENCE);
  }
}
