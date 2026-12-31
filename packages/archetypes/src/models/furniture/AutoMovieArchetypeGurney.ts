import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { BED_BANDS } from "../../internal/bed-geometry/BED_BANDS";
import { BED_BUILD } from "../../internal/bed-geometry/BED_BUILD";
import { BED_COLORS } from "../../internal/bed-geometry/BED_COLORS";
import { BED_UNITS } from "../../internal/bed-geometry/BED_UNITS";
import type { IBedInputs } from "../../internal/bed-geometry/IBedInputs";
import { createGurneyArchetype } from "../../internal/bed-geometry/createGurneyArchetype";
import { AutoMovieArchetypeRunner } from "../../templates/mechanisms/AutoMovieArchetypeRunner";
import { declareGurneyPart } from "../../internal/part-templates/furniture/declareGurneyPart";

/** Constructs a stretcher that rolls and lifts, with long-edge seat frames. */
export namespace AutoMovieArchetypeGurney {
  /**
   * Build a stretcher with its litter at `litter`, on four swivel casters.
   *
   * @param params Optional ID and fixed values in the stretcher bands. The ID
   *   defaults to `bed`.
   * @param seed Numeric seed for omitted dimensions. Without it an omitted
   *   dimension is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeGurney.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeGurney.Affordance,
    IBedInputs.Dimension
  > {
    return createGurneyArchetype(params, seed);
  }

  /**
   * Patient and base footprint, litter height and mattress thickness in metres,
   * plus empty stretcher mass in kilograms.
   */
  export type Dimension =
    | "length"
    | "litter"
    | "mass"
    | "overallLength"
    | "overallWidth"
    | "thickness"
    | "width";

  /**
   * The affordance ids. The stretcher's head is toward `-Z`:
   *
   * - `top`: the mattress's top, the `litter` height plus the mattress
   *   `thickness` above the floor, an unrotated surface frame at its centre,
   *   `width` along `X` by `length` along `Z`, where a patient lies.
   * - `leftSide`, `rightSide`: the mattress's long edges on `+X` and `-X`, seats
   *   facing outward where a patient sits on the edge. Each frame sits at the
   *   edge's middle with `+Y` up; the seat runs the `length` and reaches half
   *   the `width` in.
   *
   * - `lift`, `liftStage` and each caster's `Swivel` and `Roll`: the joints under
   *   the litter: the lift is positive up, its columns' middle stage follows by half,
   *   and each caster turns about its upright and rolls about its axle. Casters 1 and
   *   3 stand on `+X`, 1 and 2 at the foot.
   * - `leftRailGrip`, `rightRailGrip`, `leftRailDrop` and `rightRailDrop`: present where the build has a
   *   `siderail`, as on a hospital bed, with the channels `leftRailRelease` and
   *   `rightRailRelease`.
   *
   * The channel `brake` above 0 holds every caster at the turn and the roll it has.
   *
   * It has no lift grips: it stands on casters and is rolled. Its model has no
   * push handle, so a hand moves it at a rail or at the edge at `leftSide` or
   * `rightSide`.
   */
  export type Affordance =
    | IBedInputs.CareJoint
    | IBedInputs.CareRail
    | "leftSide"
    | "rightSide"
    | "top";

  /**
   * Optional ID, build and values in the stretcher bands or a specimen's,
   * including litter height and empty body mass.
   */
  export interface IParams extends Pick<
    IBedInputs,
    | "location"
    | "id"
    | "detail"
    | "width"
    | "length"
    | "overallLength"
    | "overallWidth"
    | "litter"
    | "thickness"
    | "mass"
    | "sizes"
    | "squeeze"
  > {
    /** What it is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What the bed is made to, metres unless stated. */
  export type IBuild = IBedInputs.IGurneyBuild;

  /** The build where the author states none; an estimate where no source is named. */
  export const BUILD: Readonly<IBuild> = BED_BUILD.gurney;

  /**
   * What has a color of its own: the `frame` with its posts and rails, the
   * `mattress`, and the `tyre` of each caster.
   */
  export type Colored = IBedInputs.CareColored;

  /** The authored colors, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = BED_COLORS.gurney;

  /** Metres for lengths and kilograms for the mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BED_UNITS;

  /** The published sizes. The author states every size that has none here. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    BED_BANDS.gurney;

  /** Reference empty mass in kilograms. */
  export const REFERENCE = { mass: 100 } as const;

  /** What a stretcher part is made to: any size over the middle of its band in {@link BANDS}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Mass of the empty stretcher with its mattress, kilograms. */
    readonly mass?: number;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<Omit<IBuild, "mattressDensity">>>;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a stretcher as a part whose controls, ports and sites carry the names of
   * {@link Affordance}, beside the channels `brake`, `leftRailRelease` and `rightRailRelease`.
   * Its `base` port is on the floor under its middle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareGurneyPart(params, AutoMovieArchetypeRunner.part);
  }
}
