import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { STANDING_LAMP_SIZES } from "../../../internal/household-parts/STANDING_LAMP_SIZES";
import { declareStandingLampPart } from "../../../internal/household-parts/declareStandingLampPart";
import { LIGHT_COLORS } from "../../../internal/practical-lighting/LIGHT_COLORS";
import { STANDING_LAMP_FORMS } from "../../../internal/practical-lighting/STANDING_LAMP_FORMS";
import { createStandingLampArchetype } from "../../../internal/practical-lighting/createStandingLampArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeLight } from "./AutoMovieArchetypeLight";

/** Declares a freestanding lamp with a socket inside its shade. */
export namespace AutoMovieArchetypeStandingLamp {
  /**
   * Declare a round base at Y zero, an upright stem and a hollow shade open
   * above and below, carried by wires at the stem's top.
   * Use `detail: "high"` for a turned base with a collar below the stem.
   *
   * The `light` socket points `+Y` from the top of the stem, inside the shade.
   * The `grip` lies on the stem halfway between base and shade and faces `-X`.
   *
   * @param params Source location, a table or floor kind or a form of the
   *   author's own, optional scene ID and applicable measurements. Table lamps
   *   require an explicit mass, and a `specimen` or an own form every size. The
   *   ID defaults to `light`.
   * @param seed Compiler seed for unresolved measurements.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeStandingLamp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStandingLamp.Affordance,
    AutoMovieArchetypeStandingLamp.Dimension
  > {
    return createStandingLampArchetype(params, seed);
  }

  /**
   * The named lamps, each with the figures of one maker's product:
   *
   * - `tableLamp`: a freestanding table lamp.
   * - `floorLamp`: a freestanding floor lamp.
   */
  export type Kind = "tableLamp" | "floorLamp";

  /** What a lamp is beside its sizes. */
  export interface IForm {
    /** What it is called, which is the model's name. */
    readonly name: string;
  }

  /** The form of each kind. */
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> =
    STANDING_LAMP_FORMS;

  /** Dimensions resolved in the shared practical-light draw. */
  export type Dimension = AutoMovieArchetypeLight.Dimension;

  /** Stem `grip` below the shade and upward `light` at the top of the stem. */
  export type Affordance = "grip" | "light";

  /** Shared standing-lamp geometry inputs in metres. */
  export interface IBaseParams extends AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `light`. */
    id?: string;

    /** Overall lamp height in metres. */
    overall?: number;

    /** Stem height to the lampholder socket in metres. */
    stem?: number;

    /** Base plate diameter in metres. */
    base?: number;

    /** Shade axial height in metres. */
    height?: number;

    /** Shade diameter in metres. */
    shade?: number;

    /** Thickness of the shade's wall in metres. */
    wall?: number;

    /** Thickness of the base plate in metres. */
    plate?: number;

    /** Diameter of the stem in metres. */
    post?: number;

    /** Diameter of the wires that carry the shade in metres; 0.003 when absent. */
    spoke?: number;

    /** Number of those wires, evenly round the stem; 3 when absent. */
    spokes?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass of the shade within the lamp's mass in kilograms. */
    shadeMass?: number;
  }

  /** A named lamp, or one of the author's own form. */
  export type IParams = IKindParams | IFormedParams;

  /** A lamp of the author's own form, who states each of its sizes. */
  export interface IFormedParams extends IBaseParams {
    /** What it is. */
    form: IForm;

    /** Total lamp mass in kilograms. */
    mass: number;

    /** A form stands in place of a kind. */
    kind?: never;

    /** No maker publishes the sizes of a form of the author's own. */
    size?: never;
  }

  /** What a named lamp has beside the shared measurements. */
  export interface INamedParams extends IBaseParams {
    /**
     * `published`, the default, takes the maker's sizes; `specimen` the
     * author's, who then states each of them.
     */
    size?: AutoMovieArchetypeLight.Size;

    /** A named lamp has the form of its kind. */
    form?: never;
  }

  /**
   * Source location, named lamp, optional scene ID and applicable
   * measurements. Table lamps require an explicit total mass in kilograms.
   */
  export type IKindParams =
    | (INamedParams & {
        /** Freestanding table lamp form. */
        kind: "tableLamp";

        /** Total table lamp mass in kilograms. */
        mass: number;
      })
    | (INamedParams & {
        /** Freestanding floor lamp form. */
        kind: "floorLamp";

        /** Optional total floor lamp mass override in kilograms. */
        mass?: number;
      });

  /** The metal of base, stem and wires, and the shade. */
  export type Colored = "metal" | "shade";

  /** A standing lamp's authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> =
    LIGHT_COLORS.standing;

  /** The two accepted standing forms in table-then-floor order. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    tableLamp: true,
    floorLamp: true,
  });

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /**
   * Reference mass for a table lamp, for display and for callers without a
   * weighed table lamp. Floor lamps use their published mass.
   */
  export const REFERENCE: Readonly<{
    tableLamp: Readonly<Record<"mass", number>>;
    floorLamp: Readonly<Record<string, never>>;
  }> = {
    tableLamp: { mass: 0.81 },
    floorLamp: {},
  };

  /** The sizes of a lamp as a part, with the mass of its shade. */
  export type PartDimension =
    | "overall"
    | "stem"
    | "base"
    | "height"
    | "shade"
    | "shadeMass"
    | "plate"
    | "post"
    | "wall";

  /** One lamp of each kind, metres and kilograms. */
  export const SIZES: Readonly<
    Record<Kind, Readonly<Record<PartDimension | "mass", number>>>
  > = STANDING_LAMP_SIZES;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Kind, sizes and mass of a standing lamp. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<PartDimension, "shadeMass"> | "spoke", PartMeasure>>
    > {
    /** Which lamp of {@link SIZES} it is; `tableLamp` when absent. */
    readonly kind?: Kind;

    /** Number of wires that carry the shade, evenly round the stem; 3 when absent. */
    readonly spokes?: number;

    /** Mass of the shade, kilograms. Absent, one of another size weighs by its cloth. */
    readonly shadeMass?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass, kilograms. Absent, a lamp of {@link SIZES} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /**
   * Declare a lamp upright on the origin: a round base, a stem and an open shade.
   *
   * `light` is the top of the stem inside the shade, facing up, and `grip` the free stem
   * below the shade, taken from `-X`.
   *
   * @param params The kind and what differs from its sizes.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareStandingLampPart(params, SIZES);
  }
}
