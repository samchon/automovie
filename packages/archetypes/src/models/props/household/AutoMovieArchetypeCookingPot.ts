import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import type { IVesselInputs } from "../../../internal/container-geometry/IVesselInputs";
import { VESSEL_BANDS } from "../../../internal/container-geometry/VESSEL_BANDS";
import { VESSEL_BUILDS } from "../../../internal/container-geometry/VESSEL_BUILDS";
import { VESSEL_COLORS } from "../../../internal/container-geometry/VESSEL_COLORS";
import { VESSEL_UNITS } from "../../../internal/container-geometry/VESSEL_UNITS";
import { createCookingPotArchetype } from "../../../internal/container-geometry/createCookingPotArchetype";
import { createCookingPotLid } from "../../../internal/container-geometry/createCookingPotLid";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a steel saucepan or stockpot, open or lidded, with its handles. */
export namespace AutoMovieArchetypeCookingPot {
  /**
   * Build a floor-supported steel cooking vessel, open unless `lid` closes it.
   *
   * The saucepan's grip extends along `+X`. Stockpot grips run along
   * Z on opposite X sides and have two attachments to the wall. Both forms
   * expose an upward rim and supported inner floor. Use `detail: "high"` to round the
   * bottom, roll the rim and shape the handles and the knob.
   *
   * @param params Required saucepan or stockpot kind, its mass, and optional
   *   scene ID, sizes, build and lid. The ID defaults to the kind.
   * @param seed Numeric seed for an omitted mass. Without it an omitted mass
   *   is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeCookingPot.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCookingPot.Affordance,
    AutoMovieArchetypeCookingPot.Dimension
  > {
    return createCookingPotArchetype(params, seed);
  }

  /**
   * Build the lid of a pot as a thing of its own, standing on its lip.
   *
   * It is on when its `seat` coincides with the `edge` of an open pot of the same
   * `diameter`. The lid that `lid: true` closes a pot with only lifts along its axis,
   * and no hand can lay it aside.
   *
   * @param params The pot's diameter, the lid's own mass, and optional scene ID, wall
   *   and build. The ID defaults to `lid`.
   * @returns The admitted model or independent authored input findings.
   */
  export function createLid(
    params: AutoMovieArchetypeCookingPot.ILidParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCookingPot.Affordance,
    AutoMovieArchetypeCookingPot.Dimension
  > {
    return createCookingPotLid(params);
  }

  /** Parameters of a lid of its own. */
  export interface ILidParams extends AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `lid`. */
    id?: string;

    /** The outside rim span of the pot it closes, metres. */
    diameter: number;

    /** The lid's mass, kilograms. */
    mass: number;

    /** Thickness of that pot's wall, metres; that of the saucepan's build when absent. */
    wall?: number;

    /** What the lid is made to, over the one of {@link BUILDS}. */
    build?: Partial<ILidBuild>;

    /** What differs from the saucepan's {@link COLORS}. */
    colors?: Readonly<Partial<Pick<IColors, "lid" | "knob">>>;
  }

  /**
   * The kinds:
   *
   * - `saucepan`: a saucepan with a single long handle.
   * - `stockpot`: a stockpot with two attached side handles.
   */
  export type Kind = "saucepan" | "stockpot";

  /**
   * Outside vessel span and rim height in metres, and assembled size-specific
   * mass in kilograms.
   */
  export type Dimension = "diameter" | "height" | "mass";

  /**
   * Opening `edge` and floor `inside`, plus one `grip` or opposed `leftGrip`
   * and `rightGrip`. A `lid` adds the knob `lidGrip` and the joint `lid`, its rise. A lid of its own
   * has the knob and `seat`, the underside of its plate.
   */
  export type Affordance =
    | "grip"
    | "inside"
    | "leftGrip"
    | "rightGrip"
    | "edge"
    | "lidGrip"
    | "lid"
    | "seat";

  /** A pot by its kind: `saucepan` or `stockpot`, its sizes, build and lid. */
  export type IParams =
    | IVesselInputs.IKindParams<"saucepan">
    | IVesselInputs.IKindParams<"stockpot">;

  /** The two cooking-pot shapes in saucepan then stockpot order. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    saucepan: true,
    stockpot: true,
  });

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** A pot's well, handles and lid, metres. */
  export type IBuild = IVesselInputs.IPotBuild;

  /** A pot's lid, metres. */
  export type ILidBuild = IVesselInputs.ILidBuild;

  /** The colors of a pot, as `#rrggbb`. */
  export type IColors = IVesselInputs.IPotColors;

  /** The builds where the author states none; their sizes are estimates. */
  export const BUILDS: Readonly<Pick<IVesselInputs.IBuilds, Kind>> = {
    saucepan: VESSEL_BUILDS.saucepan,
    stockpot: VESSEL_BUILDS.stockpot,
  };

  /** The colors where the author states none. */
  export const COLORS: Readonly<Record<Kind, IColors>> = {
    saucepan: VESSEL_COLORS.saucepan,
    stockpot: VESSEL_COLORS.stockpot,
  };

  /** The unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    VESSEL_UNITS;

  /** The published sizes of each kind; the author states the mass. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>
  > = { saucepan: VESSEL_BANDS.saucepan, stockpot: VESSEL_BANDS.stockpot };

  /**
   * Reference mass in kilograms for each cooking-pot kind, for display and for
   * callers without a weighed pot.
   */
  export const REFERENCE: Readonly<Record<Kind, Readonly<Record<"mass", number>>>> = {
    saucepan: { mass: 1.1 },
    stockpot: { mass: 2.4 },
  };
}
