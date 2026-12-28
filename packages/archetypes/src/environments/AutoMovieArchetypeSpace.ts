import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerReference,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentTerrain,
  IAutoMoviePart,
  IAutoMoviePartFrame,
  IAutoMoviePartOpening,
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { composeSpace } from "../internal/space-templates/composeSpace";
import { declareBuildingSpace } from "../internal/space-templates/declareBuildingSpace";
import { declareLiftSpace } from "../internal/space-templates/declareLiftSpace";
import { declarePassageSpace } from "../internal/space-templates/declarePassageSpace";
import { declareSpaceOpening } from "../internal/space-templates/declareSpaceOpening";
import { declareSpacePlacement } from "../internal/space-templates/declareSpacePlacement";
import { declareTerrainSpace } from "../internal/space-templates/declareTerrainSpace";
import type { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";

/**
 * Pure declaration constructors for reusable nested spaces, part placements,
 * wall opening installations, buildings, terrain, lifts and passages.
 *
 * Every function returns plain immutable data without evaluating geometry,
 * placements, passages or clearances.
 */
export namespace AutoMovieArchetypeSpace {
  /** A reusable part, registered `part-model` reference, or explicit use. */
  export type IPartSlot =
    | IAutoMoviePart
    | IAutoMovieCompilerReference<"part-model">
    | IAutoMoviePartUse;

  /** Shared options for installing a part occurrence into a bare wall opening. */
  interface IOpeningBase {
    /** Non-empty tuple addressing the bare wall opening (`[buildingEntry, level, opening]`). */
    readonly path: readonly [string, ...string[]];

    /** Part occurrence filling the bare opening. */
    readonly use: IPartSlot;

    /** Public port name on `use` aligned to the wall-center cut bottom midpoint. */
    readonly mount: string;

    /**
     * Public site name on `use` whose `width` and `height`, both stated, bound the
     * passable region from its origin up; the whole cut when absent.
     */
    readonly passage?: string;

    /** Public control names on `use` governing the opening's moving leaves or shutters. */
    readonly controls: readonly string[];

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** Wall-opening installation with an explicit ordered `[x, y]` rim polygon. */
  export interface ICustomCutOpeningProps extends IOpeningBase {
    /**
     * Ordered cut rim vertices `[x, y]` in wall-plane metres (`+X` across, `+Y` up) from
     * the middle of the opening's foot, which the layout puts at its sill.
     */
    readonly cut: readonly (readonly [number, number])[];
    /** Not admitted when `cut` is stated directly. */
    readonly width?: never;
    /** Not admitted when `cut` is stated directly. */
    readonly height?: never;
  }

  /** Wall-opening installation with a rectangular cut that stands on the middle of the opening's foot. */
  export interface IRectangularCutOpeningProps extends IOpeningBase {
    /** Not admitted when rectangular bounds are stated. */
    readonly cut?: never;

    /**
     * Clear cut width in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;

    /**
     * Clear cut height in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly height: number;
  }

  /** Input declaring a wall-opening installation over a bare layout opening. */
  export type IOpeningProps =
    | ICustomCutOpeningProps
    | IRectangularCutOpeningProps;

  /** Shared fields for composing a space around a generated environment layout. */
  interface ILayoutSpaceBase {
    /** Literal identifier of the composed space declaration. */
    readonly id: string;

    /** Optional explicit identifier for the enclosed environment layout; defaults to `${id}-layout`. */
    readonly layoutId?: string;

    /** Additional environment entries placed beside the primary layout entry. */
    readonly entries?: readonly IAutoMovieEnvironmentEntry[];

    /** Named part occurrences placed directly in this space's local frame. */
    readonly places?: readonly IAutoMoviePartPlacement[];

    /** Wall opening installations consuming bare openings in the space layout. */
    readonly openings?: readonly IAutoMoviePartOpening[];

    /** Named child spaces instantiated in this space's local frame. */
    readonly children?: readonly IAutoMoviePartSpace.IChild[];

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** Input composing a building of keyed levels, rooms, stairs and mounted openings as a space. */
  export interface IBuildingSpaceProps extends ILayoutSpaceBase {
    /** Entry identifier for the building within `layout`; defaults to `"building"`. */
    readonly buildingId?: string;

    /** Building levels, rooms, bare openings and interior stairs. */
    readonly building: AutoMovieArchetypeEnvironment.IBuildingProps;

    /** Optional seed forwarded to the layout declaration. */
    readonly seed?: number;
  }

  /** Input composing a terrain surface, plantings, placed parts and nested child spaces. */
  export interface ITerrainSpaceProps extends ILayoutSpaceBase {
    /** Entry identifier for the terrain within `layout`; defaults to `"terrain"`. */
    readonly terrainId?: string;

    /** Terrain extent, relief, pads, paths and plantings. */
    readonly terrain: Omit<IAutoMovieEnvironmentTerrain, "type">;

    /** Optional seed forwarded to the layout declaration. */
    readonly seed?: number;
  }

  /** Input composing a vertical lift shaft, keyed stops and optional part placements as a space. */
  export interface ILiftSpaceProps extends ILayoutSpaceBase {
    /** Entry identifier for the lift within `layout`; defaults to `"lift"`. */
    readonly liftId?: string;

    /** Lift stops, rest state, clearances and the caller's car, landing doors and call plate. */
    readonly lift: AutoMovieArchetypeEnvironment.ILiftProps;

    /** Optional seed forwarded to the layout declaration. */
    readonly seed?: number;
  }

  /** One named bridge, ramp or stair passage entry within a passage space. */
  export interface INamedPassage {
    /** Entry identifier within the space layout. */
    readonly id: string;

    /** Passage endpoints, form, clear width and optional headroom. */
    readonly passage: AutoMovieArchetypeEnvironment.IPassageProps;

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** Input composing named passages and their connected layout anchors as a reusable space. */
  export interface IPassageSpaceProps extends ILayoutSpaceBase {
    /** Named bridge, ramp or stair passages included in the space layout. */
    readonly passages: readonly INamedPassage[];

    /** Optional seed forwarded to the layout declaration. */
    readonly seed?: number;
  }

  /** Compose a reusable space from an optional environment layout, placed uses, openings and child spaces. */
  export function compose(
    input: Omit<IAutoMoviePartSpace, "type">,
  ): IAutoMoviePartSpace {
    return composeSpace(input);
  }

  /** Declare one named part occurrence positioned in a space's local frame. */
  export function placement(
    name: string,
    use: IPartSlot,
    frame: IAutoMoviePartFrame,
    location?: IAutoMovieCompilerLocation,
  ): IAutoMoviePartPlacement {
    return declareSpacePlacement(name, use, frame, location);
  }

  /** Declare a wall-opening installation over a bare layout opening. */
  export function opening(input: IOpeningProps): IAutoMoviePartOpening {
    return declareSpaceOpening(input);
  }

  /** Compose a multi-level building with bare openings, stairs, mounted part openings and child spaces. */
  export function building(input: IBuildingSpaceProps): IAutoMoviePartSpace {
    return declareBuildingSpace(input);
  }

  /** Compose a terrain layout with placed parts (such as trees or props) and nested child spaces. */
  export function terrain(input: ITerrainSpaceProps): IAutoMoviePartSpace {
    return declareTerrainSpace(input);
  }

  /** Compose a vertical lift shaft with keyed stops and optional part placements as a reusable space. */
  export function lift(input: ILiftSpaceProps): IAutoMoviePartSpace {
    return declareLiftSpace(input);
  }

  /** Compose named bridges, ramps or stair passages with connected layout entries as a reusable space. */
  export function passage(input: IPassageSpaceProps): IAutoMoviePartSpace {
    return declarePassageSpace(input);
  }
}
