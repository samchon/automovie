import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../internal/detail-forms/dressModel";
import { INSTRUMENT_BANDS } from "../../internal/instrument-construction/INSTRUMENT_BANDS";
import { INSTRUMENT_BUILD_UNITS } from "../../internal/instrument-construction/INSTRUMENT_BUILD_UNITS";
import type { InstrumentDimension } from "../../internal/instrument-construction/InstrumentDimension";
import { SIDE_DRUM_BUILD } from "../../internal/instrument-construction/SIDE_DRUM_BUILD";
import { SIDE_DRUM_COLORS } from "../../internal/instrument-construction/SIDE_DRUM_COLORS";
import { createSideDrumArchetype } from "../../internal/instrument-construction/createSideDrumArchetype";
import { sideDrumDress } from "../../internal/instrument-construction/sideDrumDress";
import { declareSideDrumPart } from "../../internal/percussion-forms/declareSideDrumPart";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeDrumKit } from "./AutoMovieArchetypeDrumKit";

/** Declares a side drum with its two skins, hoops and snares. */
export namespace AutoMovieArchetypeSideDrum {
  /**
   * A side drum with separate batter-head and carrier contacts.
   *
   * A hollow shell carries a skin over either end and a hoop round each, with
   * the snares across the lower skin. The drum stands on its lower hoop. The
   * head surface accepts a stick contact and sling marks the carrier hook.
   *
   * @param params The source location, construction sizes and measured overrides.
   * @param seed The compiler seed for unresolved measured dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeSideDrum.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSideDrum.Affordance,
    InstrumentDimension
  > {
    const { detail, ...drum } = params;
    return dressModel(
      createSideDrumArchetype(drum, seed),
      detail,
      sideDrumDress(drum.build),
    );
  }

  /**
   * A side drum as a composable part, at the sizes of {@link REFERENCE} where the author states
   * no other.
   *
   * It stands as {@link create} stands it, and its places have the names of {@link Affordance}.
   * The reference mass holds for the reference sizes with the rods and snares of {@link BUILD}.
   * Any other drum weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSideDrumPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole drum, kilograms. */
    readonly kg?: number;
  }

  /** One drum in metres and kilograms, at the published figures of {@link BANDS}. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    diameter: INSTRUMENT_BANDS.sideDrum.diameter!.value,
    depth: INSTRUMENT_BANDS.sideDrum.depth!.value,
    mass: INSTRUMENT_BANDS.sideDrum.mass!.value,
  };

  /**
   * The dimensions the compiler resolves, in metres unless the draw
   * records kilograms. `depth` runs from skin to skin and `diameter` is the
   * shell's.
   */
  export type Dimension = "depth" | "diameter" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    INSTRUMENT_BUILD_UNITS;

  /** The published figures of a side drum. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    INSTRUMENT_BANDS.sideDrum;

  /**
   * The affordance ids, each an unrotated frame with `+Y` up:
   *
   * - `head`: the batter head's centre on top of the shell, the surface the
   *   sticks strike; it spans the drum's `diameter` along `X` and `Z`.
   * - `sling`: a hook under the upper hoop on the shell's `+X` side, where a
   *   sling or a carrier holds the drum.
   */
  export type Affordance = "head" | "sling";

  /**
   * Authored sizes in metres and mass in kilograms. A size the author leaves
   * out is the published drum's.
   */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Partial<Record<Dimension, number>> & {
    location?: IAutoMovieCompilerLocation;
    id?: string;

    /** The build; each part left out is {@link BUILD}'s. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /** The build of a drum, as shares of its diameter or its depth. */
  export interface IBuild {
    /** Thickness of the shell, of the diameter. */
    shell: number;

    /** Thickness of a skin, of the depth. */
    skin: number;

    /** The hoops round both skins. */
    hoop: AutoMovieArchetypeDrumKit.IHoop;

    /** The rods that stretch both skins; none for a drum tensioned by rope. */
    rods: IRods | null;

    /** The strands across the lower skin; none for a tenor drum. */
    snares: ISnares | null;
  }

  /** The rods from hoop to hoop, evenly round the drum. */
  export interface IRods {
    /**
     * How many there are.
     *
     * @type uint32
     * @minimum 1
     */
    count: number;

    /** Diameter of a rod, of the drum's. */
    thick: number;

    /** The lug on the shell that a rod goes through. */
    lug: ILug;
  }

  /** A lug, from the shell's wall out to the middle of its rod. */
  export interface ILug {
    /** Across the rod along the shell, of the drum's diameter. */
    wide: number;

    /** Along the rod, of the drum's depth. */
    high: number;
  }

  /** The strands that rattle on the lower skin, of the drum's diameter. */
  export interface ISnares {
    /**
     * How many strands lie side by side.
     *
     * @type uint32
     * @minimum 2
     */
    count: number;

    /** Length of a strand. */
    long: number;

    /** From the first strand to the last. */
    wide: number;

    /** Diameter of a strand. */
    thick: number;
  }

  /** The build of a drum whose author states none; the sizes are estimates. */
  export const BUILD: IBuild = SIDE_DRUM_BUILD;

  /**
   * What of a drum has a color of its own:
   *
   * - `chrome`: the hoops, the rods and their lugs.
   * - `shell`: the shell.
   * - `skin`: the skins.
   * - `snares`: the strands under it.
   */
  export type Colored = "chrome" | "shell" | "skin" | "snares";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = SIDE_DRUM_COLORS;
}
