import type {
  AutoMovieStagingUnit,
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieCompiledModel,
  IAutoMovieModel,
  IAutoMovieModelDrawing,
  IAutoMovieModelProducts,
  IAutoMovieModelShape,
  IAutoMovieModelShapeTube,
  IAutoMoviePartBoundary,
  IAutoMoviePartFrame,
  IAutoMoviePartPort,
  IAutoMoviePartSeamPolicy,
  IAutoMoviePartSurface,
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPartLaws } from "./AutoMovieGeometryPartLaws";

/**
 * Immutable structural, physical and provenance tables compiled from a part-model tree.
 *
 * Permanently fixed motion is collapsed into rigid link groups while empty moving frames
 * and articulated joints preserve their coordinates and local transforms. Visual detail
 * intent and seam requests are stored separately so physical layout, mass and collision
 * stay identical across Low and High detail.
 */
export interface IAutoMovieGeometryPartCompiled {
  /** Active scopes for physical products evaluated on demand. */
  readonly partLaws?: readonly AutoMovieGeometryPartLaws.IScope[];

  /** Stable identifier of the compiled model. */
  readonly id: string;

  /** Identifier of the fixed root link group. */
  readonly rootLink: string;

  /** Compiled physical model tables at rest. */
  readonly model: IAutoMovieCompiledModel;

  /** Default Low-detail display model at rest. */
  readonly scene: IAutoMovieModel;
  /** Scene names disambiguated from physical sites, mapped back to their joint ids. */
  readonly sceneJointIds?: Readonly<Record<string, string>>;

  /** Compiled part identifiers belonging to `rootLink` (not carried by any moving joint). */
  readonly fixedParts: readonly string[];

  /** Feature provenance table mapping compiled parts back to occurrence paths. */
  readonly features: IAutoMovieModelProducts["features"];

  /** Physical contact points and outward normals for compiled sites. */
  readonly contacts: IAutoMovieModelProducts["contacts"];

  /** Compiled part identifiers without a physical mass contribution (such as drawn-only leaves). */
  readonly unweighed: readonly string[];

  /** Physical parts with no assigned mass, excluding known weightless colliders and drawings. */
  readonly unknownMass?: readonly string[];

  /** Validated link-local masses awaiting a physical product request. */
  readonly deferredMass?: readonly IAutoMovieGeometryPartCompiled.IMassItem[];

  /** Shares still awaiting the first enclosing total, only for a reference. */
  readonly pendingAllocated?: readonly IAutoMovieGeometryPartCompiled.IPendingAllocated[];

  /** Imported bodies without one drawing, in their carrier frame for reuse by a parent. */
  readonly bodyGroups?: readonly {
    readonly id: string;
    readonly link: string;
    readonly solids: readonly IAutoMoviePhysicalShape[];
  }[];

  /** Collision shapes keyed by part or independent body identifier, in model rest coordinates. */
  readonly solids: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>;

  /** Articulated joints ordered from the root link outward. */
  readonly joints: IAutoMovieModelProducts["joints"];

  /** Owning link identifier for each compiled part identifier. */
  readonly links: Readonly<Record<string, string>>;

  /** Resolved rest transform of each link in model coordinates. */
  readonly linkFrames: Readonly<Record<string, IAutoMovieTransform>>;

  /** Parent link identifier for each link, or `null` for `rootLink`. */
  readonly linkParents: Readonly<Record<string, string | null>>;

  /** Direct child link identifiers for each link. */
  readonly linkChildren: Readonly<Record<string, readonly string[]>>;

  /** Per-part physical mass in kilograms keyed by compiled part identifier. */
  readonly masses: Readonly<Record<string, number>>;

  /** Per-part physical mass properties in model rest coordinates. */
  readonly moments: Readonly<Record<string, IAutoMovieCombinePhysicalMassProperties.IPart>>;

  /** Aggregated physical mass properties per link in that link's local frame. */
  readonly linkProperties: Readonly<Record<string, IAutoMovieCompiledModel.IMassProperties>>;

  /** Authored home coordinates per articulated joint identifier (degrees for hinges, metres for slides). */
  readonly jointHomes: Readonly<Record<string, number>>;

  /** Authored drive mode per articulated joint identifier. */
  readonly jointDrives: Readonly<Record<string, "independent" | "follower" | "passive">>;

  /** Public ports exported at the root, keyed by literal public port name. */
  readonly ports: Readonly<Record<string, IAutoMovieGeometryPartCompiled.IPort>>;

  /** Exact suffixes of public course groups, in authored order, for assembly forwarding. */
  readonly courseKeys?: Readonly<Partial<Record<"ports" | "sites" | "controls" | "bands", Readonly<Record<string, readonly string[]>>>>>;

  /** Declared export groups without copies, by field. Omission means none. */
  readonly absentCourseKeys?: Readonly<Partial<Record<"ports" | "sites" | "controls" | "bands", readonly string[]>>>;

  /** Individual names omitted by a condition, so parents can forward the omission through aliases. */
  readonly absentExports?: Readonly<Partial<Record<"ports" | "sites" | "controls" | "bands" | "boundaries", readonly string[]>>>;

  /** Whether at least one declared course built zero copies (valid `least: 0` or refused count). */
  readonly absentCourse?: true;

  /** Compiled solid ids eligible for individual detachment by a parent assembly. */
  readonly looseParts?: readonly string[];

  /** Public controls exported at the root, keyed by literal public control name. */
  readonly controls: Readonly<Record<string, IAutoMovieGeometryPartCompiled.IControl>>;

  /** Public usable sites exported at the root, keyed by literal public site name. */
  readonly sites: Readonly<Record<string, IAutoMovieGeometryPartCompiled.ISite>>;

  /** Public rolling contact bands exported at the root, keyed by literal public band name. */
  readonly bands: Readonly<Record<string, IAutoMovieGeometryPartCompiled.IBand>>;

  /** Compiled drawn-only webs spanning moving links, keyed by compiled part identifier. */
  readonly webs?: Readonly<Record<string, IAutoMovieGeometryPartCompiled.IWeb>>;

  /** Public visual boundaries exported at the root, keyed by literal public boundary name. */
  readonly boundaries: Readonly<Record<string, IAutoMovieGeometryPartCompiled.IBoundary>>;

  /** Declared visual seam requests collected across the compiled hierarchy. */
  readonly seams: readonly IAutoMovieGeometryPartCompiled.ISeam[];

  /** Per-occurrence provenance and visual detail metadata across the tree. */
  readonly occurrences: readonly IAutoMovieGeometryPartCompiled.IOccurrence[];

  /** Internal rig channels declared anywhere in the hierarchy, keyed by internal channel id. */
  readonly channels: Readonly<Record<string, IAutoMovieGeometryPartCompiled.IChannel>>;

  /**
   * Resolved coupling laws binding follower joints and channels to leaders, in topological
   * order. Several may bound one coordinate, and one that sets it stands before those.
   */
  readonly laws: readonly IAutoMovieGeometryPartCompiled.ILaw[];

  /** Resolved locks with a closed interval for either release or engagement. */
  readonly latches: readonly IAutoMovieGeometryPartCompiled.ILatch[];

  /** Stated rig data forwarded to downstream kinematics and physics consumers. */
  readonly statedRig: IAutoMovieModelProducts.IStatedRig | null;

  /** Changing solid descriptors from leaf forms with `follows`, keyed by owning link. */
  readonly forms?: readonly IAutoMovieGeometryPartCompiled.IForm[];

  /** Outermost assembly's own articulated joint link identifiers (excluding nested links and root). */
  readonly ownLinks?: readonly string[];

  /** Public site names omitted as staging frames due to a Table 2/3 clash with a joint-driving control. */
  readonly clashedSites?: readonly string[];

  /**
   * Record of each material that the parts, the sites and the bands name, by its identifier.
   * A name that no common material has is without an entry.
   */
  readonly substances: IAutoMovieModelProducts["substances"];

  /**
   * Disjoint drawing-group provenance emitted for keyed extrusion paint zones and face-targeted
   * layers (#8822), enabling Render/Compiler material group consumption without losing logical part identity.
   */
  readonly drawingGroups?: readonly IAutoMovieGeometryPartCompiled.IDrawingGroup[];
}

export namespace IAutoMovieGeometryPartCompiled {
  /** Unclaimed stock measured in its owning link, before the enclosing allocation. */
  export interface IPendingAllocated {
    /** A leaf with neither an explicit share nor a relative density. */
    readonly plain?: true;
    /** Stated share, or null to use the volume of all cells. */
    readonly share: number | null;
    readonly volume: number;
    /** Local assembly use, replaced at each enclosing level. */
    readonly use?: string;
    readonly path: readonly (string | number)[];
    readonly cells: readonly {
      readonly partId: string;
      readonly link: string;
      readonly volumeFraction: number;
      readonly localCom: IAutoMovieVector3;
      readonly unitInertia: IAutoMovieVector3;
      readonly localInertiaRotation: IAutoMovieTransform["rotation"];
    }[];
  }

  /** One contribution in its carrying link before rest placement. */
  export interface IMassItem {
    readonly partId: string;
    readonly link: string;
    readonly mass: number;
    readonly localCom: IAutoMovieVector3;
    readonly inertia: IAutoMovieVector3;
    readonly localInertiaRotation: IAutoMovieTransform["rotation"];
    readonly path: readonly (string | number)[];
  }

  /** Resolved public port on one rigid link. */
  export interface IPort {
    /** Link identifier carrying this port. */
    readonly link: string;

    /** Frame of the port in its owning link's local coordinates. */
    readonly frame: IAutoMovieTransform;

    /** Frame of the port in model rest coordinates. */
    readonly restFrame: IAutoMovieTransform;

    /** Accepted structural connection direction. */
    readonly accepts: IAutoMoviePartPort["accepts"];

    /** Bound endpoints of a sheet pin in the port frame. */
    readonly edgeRun?: IAutoMoviePartPort.IEdgeRun;

    /** Optional radial mating specification in metres. */
    readonly fit?: IAutoMoviePartPort.IFit;

    /** Stable occurrence path owning this port. */
    readonly occurrence: readonly string[];
  }

  /** Resolved public control targeting an articulated joint or rig channel. */
  export interface IControl {
    /** Whether this control addresses a kinematic joint or an observation/actuation channel. */
    readonly kind: "joint" | "channel";

    /** Internal joint or channel identifier in this compiled record. */
    readonly target: string;

    /** Optional axis identifier for multi-axis imported joints. */
    readonly axisId?: string;

    /** Drive ownership mode. */
    readonly drive: "independent" | "follower" | "passive";

    /** Whether a caller may command this control directly. */
    readonly writable: boolean;

    /** Coordinate unit (`"deg"` for hinge, `"m"` for slide, `"share"` or channel unit). */
    readonly unit: string;

    /** Closed coordinate limits in declared units, or `null` when endless/unbounded. */
    readonly range: readonly [number, number] | null;

    /** Authored rest/home value in declared units. */
    readonly home: number;

    /** Stable occurrence path owning this control. */
    readonly occurrence: readonly string[];
  }

  /** Resolved usable contact or passage site on one rigid link. */
  export interface ISite {
    /** Link identifier carrying this site. */
    readonly link: string;

    /** Frame of the site in its owning link's local coordinates. */
    readonly frame: IAutoMovieTransform;

    /** Frame of the site in model rest coordinates. */
    readonly restFrame: IAutoMovieTransform;

    /** Surface geometry descriptor. */
    readonly surface: IAutoMoviePartSurface["surface"];

    /** Optional span along local `+X` in metres. */
    readonly width?: number;

    /** Optional span along local `+Z` in metres. */
    readonly depth?: number;

    /** Optional clear height along local `+Y` in metres. */
    readonly height?: number;

    /** Optional contact hold constraints. */
    readonly holds?: IAutoMoviePartSurface["holds"];

    /** Optional transverse breaking load limit in newtons derived from `bears`. */
    readonly load?: number;

    /** Optional surface material identifier. */
    readonly material?: string;

    /** Stable occurrence path owning this site. */
    readonly occurrence: readonly string[];
  }

  /** Resolved rolling contact in the public model product. */
  export type IBand = IAutoMovieModelProducts.IRollingBand;

  /** Resolved exportable visual boundary on one part occurrence. */
  export interface IBoundary {
    /** Link identifier carrying this boundary. */
    readonly link: string;

    /** Owning occurrence path. */
    readonly occurrence: readonly string[];

    /** Compiled part identifiers belonging to the occurrence carrying this boundary. */
    readonly partIds: readonly string[];

    /** Occurrence rest frame in its owning link's local coordinates. */
    readonly frameInLink: IAutoMovieTransform;

    /** Occurrence rest frame in model coordinates. */
    readonly restFrame: IAutoMovieTransform;

    /** Resolved visual detail intent for this occurrence. */
    readonly detail: "low" | "high";

    /** Whether a use or copy inside the model states that detail, as `IOccurrence` says. */
    readonly detailStated: boolean;

    /** Bound boundary specification. */
    readonly boundary: IAutoMoviePartBoundary;

    /** Bound high-detail drawing form of the owning leaf, if any. */
    readonly drawingForm: IAutoMovieModelDrawing["form"] | null;

    /** Whether the owning geometry is deforming (skin/morph/contact). */
    readonly deforming: boolean;

    /** Whether an intervening breakable or detachable seam separates this boundary. */
    readonly breakable: boolean;

    /** Whether this boundary originates from a supplied import without matching loft feature. */
    readonly unmappedImport: boolean;

    /** Reflection of the owning occurrence, as `IOccurrence` says. `boundary` states the unreflected loft. */
    readonly mirror?: readonly [number, number, number];

    /** Scale of the owning occurrence, as `IOccurrence` says. `boundary` states the unscaled loft. */
    readonly scale?: number;

    /** Relative declaration path for diagnostics. */
    readonly sourcePath: readonly (string | number)[];
  }

  /** Resolved visual seam request between two visual boundaries. */
  export interface ISeam {
    /** First boundary endpoint, or `null` if its reference failed to resolve. */
    readonly a: IBoundary | null;

    /** Second boundary endpoint, or `null` if its reference failed to resolve. */
    readonly b: IBoundary | null;

    /** Requested continuity policy and tolerances. Its distance has the scale of the assembly that states it. */
    readonly policy: IAutoMoviePartSeamPolicy;

    /** Occurrence path of the assembly declaring this seam. */
    readonly assembly: readonly string[];

    /** Relative declaration path for diagnostics. */
    readonly sourcePath: readonly (string | number)[];
  }

  /** Per-occurrence provenance and visual detail metadata. */
  export interface IOccurrence {
    /** Stated mass and enclosed cubic metres before partition into cells. */
    readonly measured?: { readonly kg: number; readonly volume: number };
    /** Additional drawing segment of the preceding bent leaf, not a second source. */
    readonly continuation?: true;
    /** Stable occurrence path segments (root to leaf). */
    readonly path: readonly string[];

    /** Link identifier carrying this occurrence. */
    readonly link: string;

    /** Occurrence rest frame in its owning link's local coordinates. */
    readonly frameInLink: IAutoMovieTransform;

    /** Occurrence rest frame in model coordinates. */
    readonly restFrame: IAutoMovieTransform;

    /** Resolved visual detail intent (`"low"` or `"high"`). */
    readonly detail: "low" | "high";

    /**
     * Whether a use or copy inside the model states that detail. It then stays when another
     * model uses this one. Otherwise the detail of the using model takes its place.
     */
    readonly detailStated: boolean;

    /** Compiled part identifiers emitted for this occurrence. */
    readonly partIds: readonly string[];

    /** Optional bound high-detail replacement drawing form for a leaf occurrence. */
    readonly drawingForm: IAutoMovieModelDrawing["form"] | null;

    /**
     * Bound shape in the drawing frame with the covers of the leaf, for finishes that follow the
     * generating outline. Its sizes are those before occurrence scaling.
     */
    readonly shape?: IAutoMovieModelShape;

    /** The centered tube of a walled strut, including overlap, before occurrence scaling. */
    readonly strutWall?: IAutoMovieModelShapeTube;

    /** Whether a high-detail drawing is required by declared boundaries on this occurrence. */
    readonly requiresDrawing: boolean;

    /** Whether the occurrence carries any deforming mesh (skin/targets/contact). */
    readonly deforming: boolean;

    /** Whether this occurrence is drawn-only (contributes no mass or collider). */
    readonly drawnOnly: boolean;

    /** Whether this occurrence comes from a supplied asset import (which has no leaf `drawing` slot). */
    readonly imported?: true;

    /** Per-axis reflection signs `[sx, sy, sz]` (`1` or `-1`) when mirrored via `use.mirror`; absent when unreflected. */
    readonly mirror?: readonly [number, number, number];

    /** Cumulative positive uniform scale factor when scaled via `use.scale`; absent when `1`. */
    readonly scale?: number;

    /** Material identifier of this occurrence, if any. */
    readonly material: string | null;

    /** Relative declaration path for diagnostics. */
    readonly sourcePath: readonly (string | number)[];
  }

  /** Internal rig channel metadata. */
  export interface IChannel {
    /** Internal channel identifier. */
    readonly id: string;

    /** Unit name of the channel. */
    readonly unit: AutoMovieStagingUnit;

    /** Closed range or `null` when unbounded. */
    readonly range: readonly [number, number] | null;

    /** Rest value of the channel. */
    readonly rest: number;

    /** Greatest change per second, where one is stated. */
    readonly speed?: number;

    /** Greatest error that counts as none, where one is stated. */
    readonly tolerance?: number;
  }

  /** One row in a piecewise-linear follower coupling table. */
  export interface ILawRow {
    /** Leader coordinate value. */
    readonly leader: number;

    /** Follower coordinate value. */
    readonly follower: number;
  }

  /** One linear-ratio or piecewise-linear term in a follower coupling law. */
  export type ILawTerm =
    | {
        readonly type: "ratio";
        readonly id: string;
        readonly ratio: number;
        readonly times?: string;
      }
    | {
        readonly type: "table";
        readonly id: string;
        readonly table: readonly ILawRow[];

        /** States that the rows are one round of a leader that goes on without end. */
        readonly repeats?: true;
        readonly times?: string;
      };

  /** Resolved follower coupling law evaluated in topological order. */
  export interface ILaw {
    /** Internal follower coordinate identifier. */
    readonly id: string;

    /** Whether the follower may invert back to its leader. */
    readonly reversible: boolean;

    /** Summand terms forming the follower coordinate. A law without any reads 0. */
    readonly terms: readonly ILawTerm[];

    /**
     * Least and greatest amount by which the coordinate may differ from the sum of `terms`,
     * in its unit. An end of `null` is open. Absent, the coordinate equals the sum. Where the
     * ends differ, the coordinate keeps its own value and is moved only as far as the nearer
     * end.
     */
    readonly slack?: readonly [least: number | null, most: number | null];

    /**
     * Positive tooth spacing in the follower's unit for a one-way ratchet law. When a prior
     * pose is supplied, advances engage from the tooth already reached instead of restarting
     * from zero.
     */
    readonly pitch?: number;
  }

  /** One closed engagement condition on a coordinate for a latch. */
  export interface ILatchCondition {
    /** Internal channel or joint identifier checked by this condition. */
    readonly by: string;

    /** Closed interval in which this condition is engaged. */
    readonly range: readonly [number, number];
  }

  /** A pose keeps a coordinate if the lock is engaged at both ends of the move. */
  export type ILatch = {
    /** Coupling identifier. */
    readonly id: string;

    /** Internal joint identifier being locked. */
    readonly locked: string;

    /** Internal channel or joint identifier controlling the latch. */
    readonly by: string;

    /**
     * Additional closed engagement conditions that must all hold alongside `by`.
     *
     * Conditions on `locked` itself gate engagement at the starting pose while remaining
     * satisfied when `locked` is kept at its engaged value.
     */
    readonly also?: readonly ILatchCondition[];
  } & (
    /** An ordinary latch releases inside the closed range. */
    | { readonly free: readonly [number, number] }
    /** A zero-slack sum holds its engagement value inside the closed range. */
    | { readonly engaged: readonly [number, number] }
  );

  /** Posed frame representation in public tuple form. */
  export type PartFrame = IAutoMoviePartFrame;

  /** Changing solid descriptor attached to one compiled link. */
  export type IForm = IAutoMovieModelProducts.IForm;

  /** Drawn-only surface anchored to moving links, with no solid, mass or contact. */
  export interface IWeb {
    /** Compiled scene part identifier for this web mesh. */
    readonly partId: string;

    /** Number of authored lines across the web (at least 2). */
    readonly rows: number;

    /** Number of places along each line (at least 2). */
    readonly cols: number;

    /** Whether the last line closes back onto the first line. */
    readonly closed: boolean;

    /** Whether vertex normals smooth along each line. */
    readonly smooth: boolean;

    /** Row-major (`r * cols + c`) link-local anchor points. */
    readonly anchors: readonly {
      readonly link: string;
      readonly localPoint: IAutoMovieVector3;
    }[];
  }

  /** Disjoint drawing group emitted for a keyed paint zone or named-face layer (#8822). */
  export interface IDrawingGroup {
    /** Compiled scene part identifier carrying this group's triangles. */
    readonly partId: string;

    /** Logical owning occurrence path. */
    readonly occurrence: readonly string[];

    /** Generating face or keyed segment name (`null` for the residual base group). */
    readonly face: string | null;

    /** Resolved extrusion paint-zone identifier, when sourced from `paintZones`. */
    readonly zoneId?: string;

    /** Material identifier bound to this group in `scene.materials`. */
    readonly material: string | null;

    /** Optional clipped UV band `[minMeters, maxMeters]` along the chart secondary axis. */
    readonly band?: readonly [number, number];
  }
}
