import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { APPLIANCE_BANDS } from "../../../internal/cabinet-and-appliance/APPLIANCE_BANDS";
import { APPLIANCE_UNITS } from "../../../internal/cabinet-and-appliance/APPLIANCE_UNITS";
import type { ApplianceDimension } from "../../../internal/cabinet-and-appliance/ApplianceDimension";
import { REFRIGERATOR_BUILD } from "../../../internal/cabinet-and-appliance/REFRIGERATOR_BUILD";
import { REFRIGERATOR_COLORS } from "../../../internal/cabinet-and-appliance/REFRIGERATOR_COLORS";
import { createRefrigeratorArchetype } from "../../../internal/cabinet-and-appliance/createRefrigeratorArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { declareRefrigeratorPart } from "../../../internal/part-templates/interior/declareRefrigeratorPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A fridge with a freezer, each behind a door with a handle. */
export namespace AutoMovieArchetypeRefrigerator {
  /**
   * A wall-backed fridge-freezer with right-hinged doors, attached handles and
   * the build's shelves as landing surfaces, four where none are stated.
   *
   * Fridge and freezer are open rooms behind their doors, with a divider between
   * them; each door carries its handle on two mounts. The
   * fixture is centred on X, with its back at Z = 0 and its front towards +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed Resolves unspecified values.
   * @returns The model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeRefrigerator.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRefrigerator.Affordance,
    ApplianceDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createRefrigeratorArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.appliance,
    );
  }

  /**
   * The affordance ids. The fridge-freezer faces `+Z` with its back at `Z = 0`,
   * the freezer's room the build's share of the height inside, 87/302 where none
   * is stated, and the fridge's above it:
   *
   * - `fridgeDoor`, `freezerDoor`: each door's hinge on its `+X` edge in the
   *   door's front plane, halfway up the door, its `+Y` the vertical axis and
   *   its `+X` along the leaf toward `-X`. Each opens toward `+Z` by the build's
   *   `swing`, 90 degrees where none is stated, and carries its leaf and handle
   *   bar.
   * - `fridgeGrip`, `freezerGrip`: each door's handle bar near its free `-X`
   *   edge, standing out from the door, a handle one hand pulls in a power
   *   grip; any turn about it is the same grasp. The fridge's sits at
   *   `pullHeight`, the freezer's bar ends at the freezer door's top. Each frame
   *   is at the bar's middle and has
   *   `+X` up the bar and `+Y` along `+Z`, and rides its door.
   * - `shelf1`, `shelf2` and on: the fridge's glass shelves from the bottom up, at
   *   even steps inside it, each an unrotated stack-top with `+Y` up whose
   *   footprint is the inside width by the shelf's depth, where food is set.
   */
  export type Affordance =
    | "freezerDoor"
    | "freezerGrip"
    | "fridgeDoor"
    | "fridgeGrip"
    | `shelf${number}`;

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension = "depth" | "height" | "mass" | "pullHeight" | "width";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    APPLIANCE_UNITS;

  /** The published figures and ranges of a fridge-freezer. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = APPLIANCE_BANDS.refrigerator;

  /** The numeric overrides and optional scene identifier. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    readonly location?: IAutoMovieCompilerLocation;
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;

    /**
     * Whether the sizes are the published ones or a specimen's of the author's
     * own, who then states every one; published when absent.
     */
    sizes?: "published" | "specimen";

    /** What it is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What a fridge-freezer is made to, metres unless stated. */
  export interface IBuild {
    /** The freezer's share of the height inside, beside the fridge's. */
    freezer: number;

    /** How many shelves the fridge has. */
    shelves: number;

    /** Degrees each door opens. */
    swing: number;

    /** The thickness of the walls and of the divider. */
    wall: number;

    /** The thickness of a door. */
    door: number;

    /** The thickness of a glass shelf. */
    glass: number;

    /**
     * Density of the insulated walls and doors as a whole, kilograms per cubic metre.
     * An estimate for the wall of {@link BUILD}: state it with another wall.
     * The three densities divide the stated mass among the parts.
     */
    density: number;

    /** Density of the shelves, kilograms per cubic metre. */
    glassDensity: number;

    /** Density of the handles and their mounts, kilograms per cubic metre. */
    handleDensity: number;

    /** The bar on each door. */
    handle: IHandle;
  }

  /** A door's bar, metres. */
  export interface IHandle {
    /** Its radius. */
    radius: number;

    /** Its length. */
    length: number;

    /** How far its front stands out from the door. */
    reach: number;

    /** The radius of the two mounts that hold it. */
    mount: number;
  }

  /** The build a fridge-freezer takes where the author states none. */
  export const BUILD: Readonly<IBuild> = REFRIGERATOR_BUILD;

  /**
   * What of a fridge-freezer has a color of its own:
   *
   * - `body`: the cabinet and its doors.
   * - `metal`: the handles and their mounts.
   * - `shelf`: the shelves.
   */
  export type Colored = "body" | "metal" | "shelf";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = REFRIGERATOR_COLORS;

  /**
   * What a fridge-freezer part is made to: any size over the middle of its band in {@link BANDS}.
   */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Its mass when empty, kilograms. */
    readonly mass?: number;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<
      Partial<Omit<IBuild, "density" | "glassDensity" | "handleDensity">>
    >;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a fridge-freezer as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Its `base` port is on the floor in the middle of its back edge.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRefrigeratorPart(params);
  }
}
