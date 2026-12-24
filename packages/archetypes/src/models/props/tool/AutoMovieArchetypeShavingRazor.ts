import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { GroomingPropDrawModel } from "../../../internal/handheld-accessories/GroomingPropDrawModel";
import { createShavingRazorArchetype } from "../../../internal/handheld-accessories/createShavingRazorArchetype";
import type { AutoMovieArchetypeCareItem } from "../equipment/AutoMovieArchetypeCareItem";

/** Constructs either Mach3-format razor with a handle grip and upward cartridge. */
export namespace AutoMovieArchetypeShavingRazor {
  /**
   * Build a razor with the handle at Z zero and cartridge toward `+Z`.
   *
   * The handle grip is centred on the shaft. The cartridge's working surface
   * points `+Y` and spans the measured cartridge, and `pivot` tilts it back as
   * the skin pushes it.
   *
   * @param params Source and specimen measurements in metres, kilograms and degrees.
   * @param seed Optional stream for catalogue choices and tube length.
   * @returns The model declaration with grip and working contacts.
   */
  export function create(
    params: AutoMovieArchetypeShavingRazor.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeShavingRazor.Affordance,
    AutoMovieArchetypeCareItem.Dimension
  > {
    return createShavingRazorArchetype(params, seed);
  }

  /* The contacts and dimensions of {@link AutoMovieArchetypeShavingRazor}. */
  /**
   * Optional ID, finite handle diameter and a recorded Edwin Jagger or Gillette
   * model.
   */

  /**
   * Power `grip` at the handle midpoint, upward cartridge `face` at the blades'
   * edges, and the hinge `pivot` that carries both.
   */
  export type Affordance = "face" | "grip" | "pivot";

  /**
   * Overall Z length and handle diameter as `width`, in metres. Mass is in
   * kilograms.
   */
  export type Dimension =
    | "width"
    | "headLength"
    | "headHeight"
    | "headWidth"
    | "length"
    | "mass"
    | "pivot"
    | "bladeRise";
  /** Measured inputs for the selected specimen. */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    width: number;
    headLength: number;
    headHeight: number;
    headWidth: number;
    /** Overall length and mass of a `specimen`, a razor no `model` lists. */
    length?: number;
    mass?: number;
    /** Greatest tilt of the cartridge, degrees; 40 when absent. */
    pivot?: number;
    /** How far the blades stand out of the cartridge; 0.3 mm when absent. */
    bladeRise?: number;
    /** How many blades; three when absent. */
    blades?: number;
    /**
     * Which razor. Absent, the seed draws one of the read ones, or the specimen
     * where the author states its length and mass.
     */
    model?: Extract<GroomingPropDrawModel, "edwinJagger" | "gilletteMach3"> | "specimen";
  }
}
