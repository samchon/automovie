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
import { createHospitalBedArchetype } from "../../internal/bed-geometry/createHospitalBedArchetype";
import { declareHospitalBedPart } from "../../internal/part-templates/furniture/declareHospitalBedPart";

/** Constructs a hospital bed that rolls, lifts, sits up and drops its rails. */
export namespace AutoMovieArchetypeHospitalBed {
  /**
   * Build a hospital bed flat and with raised rails, its litter at `litter`.
   *
   * The side seats mark the long mattress edges, which a raised rail stands
   * before. `top` and the side seats span the whole flat mattress; under a
   * turned backrest only their foot part still lies on it.
   *
   * @param params Optional ID and fixed dimensions in the hospital bed bands.
   *   The ID defaults to `bed`.
   * @param seed Numeric seed for omitted dimensions. Without it an omitted
   *   dimension is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeHospitalBed.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHospitalBed.Affordance,
    IBedInputs.Dimension
  > {
    return createHospitalBedArchetype(params, seed);
  }

  /**
   * Patient and outer frame dimensions, litter height, mattress thickness and
   * rail rise in metres, plus mass in kilograms.
   */
  export type Dimension =
    | "length"
    | "litter"
    | "mass"
    | "overallLength"
    | "overallWidth"
    | "rail"
    | "thickness"
    | "width";

  /**
   * The affordance ids. The bed's head is toward `-Z`:
   *
   * - `top`: the mattress's top, the `litter` height plus the mattress
   *   `thickness` above the floor, an unrotated surface frame at its centre,
   *   `width` along `X` by `length` along `Z`, where a patient lies.
   * - `leftSide`, `rightSide`: the mattress's long edges on `+X` and `-X`, seats
   *   facing outward where a patient sits on the edge. Each frame sits at the
   *   edge's middle with `+Y` up; the seat runs the `length` and reaches half
   *   the `width` in.
   * - `leftRailGrip`, `rightRailGrip`: the siderails' tops on `+X` and `-X`, the
   *   `rail` rise above the mattress, bars a hand grips in a power grip along
   *   the mattress's `length`. Each frame sits at the rail's middle with `+X`
   *   along `+Z` and `+Y` pointing out from the bed; the flat panel top makes
   *   the grasp repeat after half a turn.
   *
   * - `lift`, `liftStage` and each caster's `Swivel` and `Roll`: the joints under
   *   the litter: the lift is positive up, its columns' middle stage follows by half,
   *   and each caster turns about its upright and rolls about its axle. Casters 1 and
   *   3 stand on `+X`, 1 and 2 at the foot.
   * - `backrestTurn`: turns the head section up about the mattress's upper crease.
   * - `leftRailDrop`, `rightRailDrop`: let a rail down by its rise, until its top
   *   is level with the mattress. A raised rail is held until the channel
   *   `leftRailRelease` or `rightRailRelease` is above 0.
   *
   * The channel `brake` above 0 holds every caster at the turn and the roll it has.
   *
   * It has no lift grips: it stands on casters and is rolled, by a hand on
   * `leftRailGrip` or `rightRailGrip`.
   */
  export type Affordance =
    | IBedInputs.CareJoint
    | IBedInputs.CareRail
    | "backrestTurn"
    | "leftSide"
    | "rightSide"
    | "top";

  /**
   * Optional ID, build and values in the hospital bed bands or a specimen's,
   * including litter height, rail rise and empty mass.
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
    | "rail"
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
  export type IBuild = IBedInputs.IHospitalBuild;

  /** The build where the author states none; an estimate where no source is named. */
  export const BUILD: Readonly<IBuild> = BED_BUILD.hospital;

  /**
   * What has a color of its own: the `frame` with its posts and rails, the
   * `mattress`, and the `tyre` of each caster.
   */
  export type Colored = IBedInputs.CareColored;

  /** The authored colors, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = BED_COLORS.hospital;

  /** Metres for lengths and kilograms for the mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BED_UNITS;

  /** The published sizes. The author states every size that has none here. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    BED_BANDS.hospital;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = { mass: 200, thickness: 0.15 } as const;

  /** What a hospital bed part is made to: any size over that of {@link BANDS} or {@link REFERENCE}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Mass of the empty bed with its mattress, kilograms. */
    readonly mass?: number;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<Omit<IBuild, "mattressDensity">>>;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a hospital bed as a part whose controls, ports and sites carry the names of
   * {@link Affordance}, beside the channels `brake`, `leftRailRelease` and `rightRailRelease`
   * and the site `backrest`, the surface of the head section that turns up with it. Its `base`
   * port is on the floor under its middle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHospitalBedPart(params);
  }
}
