import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCarrierSection,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentSpaceLink,
  IAutoMovieEnvironmentTrack,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMoviePartFrame,
  IAutoMoviePartSpace,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import type { IPartSpacePreparation } from "../internal/part-model/IPartSpacePreparation";
import type { IAutoMovieGeometryPartCompiled } from "./IAutoMovieGeometryPartCompiled";

/**
 * Immutable resolved spatial composition of placed part occurrences, wall opening
 * installations and active static geometry, with replaced occurrences suppressed from
 * duplicate static obstacles while keeping routing identity.
 */
export interface IAutoMovieGeometryPartSpaceCompiled {
  /**
   * Dependency records for an incremental resolution through `previous`.
   * Retain the original result to reuse them. They are read-only, omitted
   * from serialized scene data and absent when external resolvers are used.
   */
  readonly preparation?: IPartSpacePreparation;

  /** Root space identifier. */
  readonly id: string;

  /** All placed part occurrences across the space hierarchy in deterministic authored order. */
  readonly occurrences: readonly IAutoMovieGeometryPartSpaceCompiled.IOccurrence[];

  /** All resolved wall opening installations across the space hierarchy. */
  readonly openings: readonly IAutoMovieGeometryPartSpaceCompiled.IOpening[];

  /** Resolved openings indexed by `JSON.stringify(opening.path)` for O(1) lookup. */
  readonly openingsByPath: Readonly<
    Record<string, IAutoMovieGeometryPartSpaceCompiled.IOpening>
  >;

  /** The environment of each space that declares one, ready for the environment compiler. */
  readonly layouts: readonly IAutoMovieGeometryPartSpaceCompiled.ILayout[];

  /** Scoped routes and their fixed sections. Cars and waiting platforms remain occurrences. */
  readonly ways?: readonly IAutoMovieGeometryPartSpaceCompiled.IWay[];

  /**
   * Topologically ordered child places riding ports of moving parts (#8811).
   * Parent riding places strictly precede their descendants; cycles are omitted with findings.
   */
  readonly ridingPlaces?: readonly IAutoMovieGeometryPartSpaceCompiled.IRidingPlace[];

  /**
   * Occurrence-scoped inter-space traversal links collected across the space hierarchy (#8813).
   * Each occurrence qualifies its own paths so repeated spaces never share a link.
   */
  readonly links?: readonly IAutoMovieEnvironmentSpaceLink[];

  /**
   * Resolved space stations (`approach`, `use`, `leave` sites and clear-area overlap checks) (#8809).
   */
  readonly stations?: readonly IAutoMovieGeometryPartSpaceCompiled.IStation[];

  /**
   * Published world-space station site anchors (`[...spacePath, stationId, "approach" | "use" | "leave"]`) (#8809).
   */
  readonly stationAnchors?: readonly IAutoMovieEnvironmentAnchor[];

  /**
   * Stations belonging to layout-backed spaces deferred until `environmentLayout`
   * finishes placing furnishing and layout anchors (#8809).
   */
  readonly deferredStations?: readonly IAutoMovieGeometryPartSpaceCompiled.IDeferredStation[];

  /**
   * World-placed static display/obstacle parts for all non-replaced occurrences and
   * openings. Replaced occurrences are omitted so staging never duplicates obstacles or lights.
   */
  readonly staticParts: readonly IAutoMovieModelPart[];

  /**
   * The asked replacements that name a placed part or an opening of the space, in the order
   * in which they are resolved. The caller tells of the others, which may name a thing in a layout.
   */
  readonly replacedPaths: readonly (readonly string[])[];
}

export namespace IAutoMovieGeometryPartSpaceCompiled {
  /** One placed track. Drawings and solids remain in its local frame. */
  export interface IWay {
    readonly path: IAutoMovieEnvironmentAnchor["path"];
    readonly track: IAutoMovieEnvironmentTrack;
    readonly sections: readonly {
      readonly source: IAutoMovieEnvironmentCarrierSection;
      readonly scene: IAutoMovieModel;
      readonly shapes: readonly IAutoMoviePhysicalShape[];
    }[];
  }

  /** The environment of one copy of a space. */
  export interface ILayout {
    /** Path of the space that declares it (empty for root). */
    readonly path: readonly string[];

    /**
     * The declaration in the world frame of the copy. Each installed opening has the cut of
     * its installation in place of its own hole, so the walls are cut to it. The id is that
     * of the copy.
     */
    readonly layout: IAutoMovieEnvironmentDeclaration;
  }

  /** One placed part occurrence resolved in world coordinates. */
  export interface IOccurrence {
    /** Full scoped occurrence path including enclosing child space prefixes. */
    readonly path: readonly string[];

    /** Path of the immediately enclosing space (empty for root). */
    readonly spacePath: readonly string[];

    /** Placement world transform in metres (`parentWorld * localFrame`). */
    readonly worldFrame: IAutoMovieTransform;

    /**
     * Enclosing-space local rotation for nested slot-bounded placements so slot size checks
     * measure the part in its enclosing space frame rather than rotated world axes.
     */
    readonly localRotation?: IAutoMovieQuaternion;

    /** Tuple-encoded world placement frame. */
    readonly partFrame: IAutoMoviePartFrame;

    /** Compiled immutable part-model record for this placement. */
    readonly compiled: IAutoMovieGeometryPartCompiled;

    /** Effective positive uniform scale factor applied to this occurrence when different from `1` (`#8814`). */
    readonly scale?: number;

    /** Whether an active staged body replaces this occurrence. */
    readonly replaced: boolean;

    /** Whether this occurrence emits static obstacles/geometry (`!replaced`). */
    readonly activeStatic: boolean;
  }

  /** One forwarded public control governing an opening's moving leaves or shutters. */
  export interface IOpeningControl extends IAutoMovieGeometryPartCompiled.IControl {
    /** Literal public control name exposed on the opening part-model. */
    readonly name: string;
  }

  /** One wall opening installation with distinct cut, mount, support and passage data. */
  export interface IOpening {
    /** Full scoped opening path including enclosing child space prefixes. */
    readonly path: readonly string[];

    /** Original bare opening path `[buildingEntry, level, opening]` within the owning space layout. */
    readonly localPath: readonly [string, ...string[]];

    /** Path of the enclosing space owning this opening (empty for root). */
    readonly spacePath: readonly string[];

    /**
     * World transform of the wall-center cut plane at the opening's bottom midpoint
     * (`+X` across the opening, `+Y` up, `+Z` toward destination room or outdoors).
     */
    readonly worldFrame: IAutoMovieTransform;

    /** World transform of the opening's wall-center mount frame (identical to `worldFrame`). */
    readonly mountWorldFrame: IAutoMovieTransform;

    /** Validated public port name on `compiled` aligned to `worldFrame`. */
    readonly mount: string;

    /** Mount port rest transform in the opening model's local coordinates. */
    readonly mountFrameInModel: IAutoMovieTransform;

    /** World transform of the opening model (`worldFrame * inverse(mountFrameInModel)`). */
    readonly modelWorldFrame: IAutoMovieTransform;

    /** Validated counterclockwise wall-cut rim polygon `[x, y]` in wall-plane metres. */
    readonly cut: readonly (readonly [number, number])[];

    /** Thickness of the wall that holds the opening, metres. */
    readonly wallThickness: number;

    /**
     * Full scoped paths `[...space, entry, storey, room]` of the rooms on both sides of the
     * wall, from which `+Z` leads and to which. The second is `null` for outdoors.
     */
    readonly endpoints: readonly [
      from: readonly string[],
      to: readonly string[] | null,
    ];

    /** Optional validated public site name on `compiled` supplying the base passable region. */
    readonly passageSite: string | null;

    /**
     * Static counterclockwise base passable polygon `[x, y]` in wall-plane metres
     * (derived from `passageSite` when named, otherwise from `cut`). It may reach past
     * `cut`, where the wall stands.
     */
    readonly basePassage: readonly (readonly [number, number])[];

    /** Forwarded typed public controls governing this opening's moving leaves. */
    readonly controls: readonly IOpeningControl[];

    /** Compiled immutable part-model filling this opening. */
    readonly compiled: IAutoMovieGeometryPartCompiled;

    /** Effective positive uniform scale factor applied to this opening installation when different from `1` (`#8814`). */
    readonly scale?: number;

    /** Whether an active staged body replaces this opening occurrence. */
    readonly replaced: boolean;
  }

  /** One child place riding a moving part or port, in topological parent-before-child order (#8811). */
  export interface IRidingPlace {
    /** Full scoped path of the riding child space. */
    readonly path: readonly [string, ...string[]];

    /** Parent riding child space path, or `null` when riding directly in the root frame. */
    readonly parentPath: readonly [string, ...string[]] | null;

    /** Full scoped occurrence path of the carrying part. */
    readonly part: readonly [string, ...string[]];

    /** Optional public port name on the carrying part, or `null` for the part's root frame. */
    readonly port: string | null;

    /** Child space rest frame relative to the carrying part or port frame. */
    readonly restOffset: IAutoMovieRigidTransform;

    /** Whether a staged body currently replaces the carrying part occurrence. */
    readonly replaced: boolean;
  }

  /** One resolved space station in world coordinates with clear-area overlap checks (#8809). */
  export interface IStation {
    /** Full scoped station path `[...spacePath, id]`. */
    readonly path: readonly [string, ...string[]];

    /** Station identifier declared on its owning space. */
    readonly id: string;

    /** World-space station origin frame facing its focus (or anchor orientation when absent). */
    readonly frame: IAutoMovieRigidTransform;

    /** World-space `approach`, `use`, and `leave` site frames. */
    readonly sites: {
      readonly approach: IAutoMovieRigidTransform;
      readonly use: IAutoMovieRigidTransform;
      readonly leave: IAutoMovieRigidTransform;
    };

    /** World-space bounding box of the checked clear area, or `null` when undeclared. */
    readonly clearAreaBounds: IAutoMovieWorldBounds | null;

    /** Solid intrusions detected inside the clear area without moving any placement. */
    readonly overlaps: readonly {
      readonly solidId: string;
      readonly depth: number;
    }[];
  }

  /** Stations deferred until layout-backed anchors exist in `environmentLayout` (#8809). */
  export interface IDeferredStation {
    /** Enclosing space path (empty for root). */
    readonly spacePath: readonly string[];

    /** Stations with path anchors/focuses qualified by `spacePath` and point focuses in root world space. */
    readonly stations: readonly IAutoMoviePartSpace.IStation[];

    /** Source segment prefix within the root space declaration. */
    readonly basePath: readonly (string | number)[];
  }
}
