import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { createCookingPotArchetype } from "../../../internal/container-geometry/createCookingPotArchetype";
import { createCookingPotLid } from "../../../internal/container-geometry/createCookingPotLid";
import { type AutoMovieArchetypeVessel } from "../container/AutoMovieArchetypeVessel";

/** Constructs a steel saucepan or stockpot, open or lidded, with its handles. */
export namespace AutoMovieArchetypeCookingPot {
  /**
   * Build a floor-supported steel cooking vessel, open unless `lid` closes it.
   *
   * The saucepan's grip extends along `+X`. Stockpot grips run along
   * Z on opposite X sides and have two attachments to the wall. Both forms
   * expose an upward rim and supported inner floor.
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
  export interface ILidParams {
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

    /** What the lid is made to, over the one of `AutoMovieArchetypeVessel.BUILDS`. */
    build?: Partial<AutoMovieArchetypeVessel.ILidBuild>;

    /** What differs from the saucepan's `AutoMovieArchetypeVessel.COLORS`. */
    colors?: Readonly<Partial<Pick<AutoMovieArchetypeVessel.IPotColors, "lid" | "knob">>>;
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
    | AutoMovieArchetypeVessel.IKindParams<"saucepan">
    | AutoMovieArchetypeVessel.IKindParams<"stockpot">;

  /** The two cooking-pot shapes in saucepan then stockpot order. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    saucepan: true,
    stockpot: true,
  });

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
