import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerReference,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentTerrain,
  IAutoMoviePart,
  IAutoMoviePartFrame,
  IAutoMoviePartOpening,
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declarePassageSpace } from "../internal/primitives/declarePassageSpace";
import { declareTerrainSpace } from "../internal/primitives/declareTerrainSpace";
import { declareSpaceOpening } from "../internal/primitives/declareSpaceOpening";
import { declareSpacePlacement } from "../internal/primitives/declareSpacePlacement";
import type { AutoMovieEnvironmentFeature } from "./AutoMovieEnvironmentFeature";

/** Installations, terrain and passages in local coordinates. */
export namespace AutoMovieEnvironmentSite {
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
  export interface ILayoutSpaceBase {
    /** Literal identifier of the composed space declaration. */
    readonly id: string;

    /** Optional explicit identifier for the enclosed environment layout; defaults to `${id}-layout`. */
    readonly layoutId?: string;

    /** Layout frame relative to this space. Direct placements and children keep their own frames. */
    readonly frame?: IAutoMovieEnvironmentDeclaration["frame"];

    /** State axes for conditional layout entries, including connections. */
    readonly axes?: IAutoMovieEnvironmentDeclaration["axes"];

    /** Initial selection by literal axis name. Staging supplies subsequent changes. */
    readonly choices?: IAutoMovieEnvironmentDeclaration["choices"];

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

  /** Input composing a terrain surface, plantings, placed parts and nested child spaces. */
  export interface ITerrainSpaceProps extends ILayoutSpaceBase {
    /** Entry identifier for the terrain within `layout`; defaults to `"terrain"`. */
    readonly terrainId?: string;

    /** Terrain extent, relief, pads, paths and plantings. */
    readonly terrain: Omit<IAutoMovieEnvironmentTerrain, "type">;

    /** Optional seed forwarded to the layout declaration. */
    readonly seed?: number;
  }

  /** One named bridge, ramp or stair passage entry within a passage space. */
  export interface INamedPassage {
    /** Entry identifier within the space layout. */
    readonly id: string;

    /** Conditions for this connection. Mutually exclusive spans may share an id. */
    readonly when?: IAutoMovieEnvironmentEntry["when"];

    /** Passage endpoints, form, clear width and optional headroom. */
    readonly passage: AutoMovieEnvironmentFeature.IPassageProps;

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

  /** A named occurrence in a local frame. */
  export interface IPlacement {
    readonly name: string;
    readonly use: IPartSlot;
    readonly frame: IAutoMoviePartFrame;
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** Place one supplied part in a space. */
  export function placement(input: IPlacement): IAutoMoviePartPlacement {
    return declareSpacePlacement(input);
  }

  /** Declare a wall-opening installation over a bare layout opening. */
  export function opening(input: IOpeningProps): IAutoMoviePartOpening {
    return declareSpaceOpening(input);
  }

  /** Compose a terrain layout with placed parts (such as trees or props) and nested child spaces. */
  export function terrain(input: ITerrainSpaceProps): IAutoMoviePartSpace {
    return declareTerrainSpace(input);
  }

  /** Compose named bridges, ramps or stair passages with connected layout entries as a reusable space. */
  export function passage(input: IPassageSpaceProps): IAutoMoviePartSpace {
    return declarePassageSpace(input);
  }
}
