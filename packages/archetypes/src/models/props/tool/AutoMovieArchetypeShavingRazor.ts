import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import type { GroomingPropDrawModel } from "../../../internal/handheld-accessories/GroomingPropDrawModel";
import { SHAVING_RAZOR_BUILD } from "../../../internal/handheld-accessories/SHAVING_RAZOR_BUILD";
import { SHAVING_RAZOR_COLORS } from "../../../internal/handheld-accessories/SHAVING_RAZOR_COLORS";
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

  /** How the blades lie in the cartridge, each a share of the cartridge's own size. */
  export interface IBuild {
    /** A blade's edge, of `headWidth`. */
    bladeLength: number;

    /** A blade across its edge, of `headLength`. */
    bladeDepth: number;

    /** The run over which the blades are spread, of `headLength`. */
    bladeField: number;
  }

  /** The build of a cartridge that states nothing else. */
  export const BUILD: Readonly<IBuild> = SHAVING_RAZOR_BUILD;

  /** What of a razor has a colour of its own. */
  export type Colored = keyof typeof SHAVING_RAZOR_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = SHAVING_RAZOR_COLORS;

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
    /** What differs from {@link BUILD}. */
    build?: Readonly<Partial<IBuild>>;
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
    /**
     * Which razor. Absent, the seed draws one of the read ones, or the specimen
     * where the author states its length and mass.
     */
    model?: Extract<GroomingPropDrawModel, "edwinJagger" | "gilletteMach3"> | "specimen";
  }

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf<Extract<GroomingPropDrawModel, "edwinJagger" | "gilletteMach3">>({
      edwinJagger: true,
      gilletteMach3: true,
    }),
  } as const;
}
