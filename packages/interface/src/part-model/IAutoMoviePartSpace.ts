import type { IAutoMovieCompilerLocation } from "../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieEnvironmentCarrier } from "../environment/declaration/IAutoMovieEnvironmentCarrier";
import type { IAutoMovieEnvironmentControlLimit } from "../environment/declaration/IAutoMovieEnvironmentControlLimit";
import type { IAutoMovieEnvironmentDeclaration } from "../environment/declaration/IAutoMovieEnvironmentDeclaration";
import type { IAutoMovieEnvironmentEntry } from "../environment/declaration/IAutoMovieEnvironmentEntry";
import type { IAutoMovieEnvironmentPlace } from "../environment/declaration/IAutoMovieEnvironmentPlace";
import type { IAutoMovieEnvironmentSight } from "../environment/declaration/IAutoMovieEnvironmentSight";
import type { IAutoMovieEnvironmentSpaceLink } from "../environment/declaration/IAutoMovieEnvironmentSpaceLink";
import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieModelDraw } from "../model/declaration/IAutoMovieModelDraw";
import type { IAutoMovieMotionSpatialPath } from "../motion/command/movement/IAutoMovieMotionSpatialPath";
import type { IAutoMoviePartDeclaredFrame } from "./IAutoMoviePartDeclaredFrame";
import type { IAutoMoviePartOpening } from "./IAutoMoviePartOpening";
import type { IAutoMoviePartPlacement } from "./IAutoMoviePartPlacement";
import type { IAutoMoviePartPort } from "./IAutoMoviePartPort";

/**
 * Reusable spatial composition of an optional environment layout, placed part occurrences,
 * wall opening installations and named child spaces.
 *
 * Distinct from `IAutoMoviePart`: a space cannot occupy a part slot.
 */
export interface IAutoMoviePartSpace {
  readonly type: "space";

  /** Literal identifier of this space declaration. */
  readonly id: string;

  /**
   * Base environment layout providing rooms, walls, floors and bare openings.
   * Absent for a bare space. Numeric frame and entry sizes accept expressions
   * bound to enclosing space quantities. Nest spaces through `children` here.
   */
  readonly layout?: IAutoMoviePartSpace.Layout;

  /** Named part occurrences placed directly in this space's local frame. */
  readonly places: readonly IAutoMoviePartPlacement[];

  /** Ways in this space's frame. Cars and waiting platforms are ordinary named placements. */
  readonly ways?: readonly IAutoMovieModelDeclaration.IBind<IAutoMoviePartSpace.IWay, string>[];

  /** Wall opening installations consuming bare openings in `layout`. Absent or empty declares none. */
  readonly openings?: readonly IAutoMoviePartOpening[];

  /** Named child spaces instantiated in this space's local frame. Absent or empty declares none. */
  readonly children?: readonly IAutoMoviePartSpace.IChild[];

  /**
   * Public ports exported by this space, keyed by literal port name.
   * Absent exposes no named ports; inner anchor paths into a port-less child
   * space continue to resolve.
   */
  readonly ports?: Readonly<Record<string, IAutoMoviePartSpace.IPort>>;

  /** Explicit deterministic seed overriding the enclosing stream for this space's draw. */
  readonly seed?: number;

  /** Explicit named quantity overrides in their declared units. */
  readonly values?: Readonly<Record<string, number>>;

  /** Unit-bearing dimensional draw and constraints owned by this space. */
  readonly draw?: IAutoMovieModelDraw;

  /** Typed expressions binding local named quantities from an enclosing space draw. */
  readonly bindings?: Readonly<Record<string, IAutoMovieModelDeclaration.IExpression<string>>>;

  /** Discrete state axes declared by this space, each listing its admitted state names. */
  readonly axes?: Readonly<Record<string, readonly [string, ...string[]]>>;

  /** Concurrency limits bounding which controls inside this space may be active together. */
  readonly controlLimits?: readonly IAutoMovieEnvironmentControlLimit[];

  /** Demanded sight relations between anchors or regions of this space. */
  readonly sights?: readonly IAutoMovieEnvironmentSight[];

  /** Explicit traversal links joining anchors or ports across this space and its children. */
  readonly links?: readonly IAutoMovieEnvironmentSpaceLink[];

  /**
   * Named stations publishing `approach`, `use`, and `leave` sites and a clear
   * area derived from each station's anchor and focus (#8809).
   */
  readonly stations?: readonly IAutoMoviePartSpace.IStation[];

  /** Authored source location carried for diagnostics. */
  readonly location?: IAutoMovieCompilerLocation;
}

export namespace IAutoMoviePartSpace {
  /** One local route and the sections laid along it, independent of its moving parts. */
  export interface IWay {
    /** Literal route name within this space. */
    readonly id: string;

    /** Path or straight line in the containing space. */
    readonly way: IAutoMovieEnvironmentCarrier["way"];

    /** Whether vehicles remain upright on a banked path. */
    readonly level?: boolean;

    /** Rails or other continuous sections along the route. */
    readonly sections?: IAutoMovieEnvironmentCarrier["sections"];

    /** Named stops at distances in metres, each naming its waiting platform in places. */
    readonly stops?: readonly {
      readonly id: string;
      readonly at: number;
      readonly place: string;
    }[];
  }

  /** Named station publishing derived `approach`, `use`, and `leave` sites and clear area (#8809). */
  export interface IStation {
    /** Literal station id unique among stations in this space. */
    readonly id: string;

    /** Anchor path in this space that locates the station. */
    readonly anchor: readonly [string, ...string[]];

    /**
     * Focus anchor path or local 3D point that sets station facing. Absent
     * retains the anchor's own orientation.
     */
    readonly focus?: readonly [string, ...string[]] | IAutoMovieVector3;

    /** Offset of the `approach` site in the station's local frame, metres. */
    readonly approach?: IAutoMovieVector3;

    /** Offset of the `use` site in the station's local frame, metres. */
    readonly use?: IAutoMovieVector3;

    /** Offset of the `leave` site in the station's local frame, metres. */
    readonly leave?: IAutoMovieVector3;

    /** Required solid-free clear box in the station's local frame, metres. */
    readonly clearArea?: IAutoMoviePartSpace.IClearArea;
  }

  /** Local axis-aligned clear box checked against solids without moving any part (#8809). */
  export interface IClearArea {
    /** @exclusiveMinimum 0 */
    readonly width: number;
    /** @exclusiveMinimum 0 */
    readonly depth: number;
    /** @exclusiveMinimum 0 */
    readonly height: number;
    readonly offset?: IAutoMovieVector3;
  }

  /** Public port exported by a space, publishing one own anchor with its connection role. */
  export interface IPort {
    /**
     * Own anchor path inside this space addressed by this public port
     * (layout entry anchor, placed part port, or child space port/anchor).
     */
    readonly anchor: readonly [string, ...string[]];

    /**
     * Accepted connection direction: incoming (`"base"`), outgoing (`"support"`),
     * or `"both"`. Placement `on` targets read `"support"` or `"both"`; `by`
     * targets read `"base"` or `"both"`.
     */
    readonly accepts: IAutoMoviePartPort["accepts"];

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }

  /**
   * Layout declaration whose numeric frame and entry sizes, outlines, spans and
   * offsets accept expressions bound to enclosing space quantities, while `seed`,
   * `choices`, `couplings`, `lightSets`, `location` and nested compiler
   * declarations or part uses keep their own types.
   */
  export type Layout = Omit<IAutoMovieEnvironmentDeclaration, "frame" | "entries" | "space"> & {
    readonly frame?: IAutoMovieModelDeclaration.IBind<IAutoMovieRigidTransform, string>;
    readonly entries: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieEnvironmentEntry, string>[];
  };

  /** Fields shared by every named child space occurrence. */
  export interface IChildCommon {
    /**
     * Literal child name unique among sibling children, prefixed onto nested
     * placement and opening paths and used to key this child's draw stream.
     */
    readonly name: string;

    /** Nested space declaration instantiated by this child occurrence. */
    readonly space: IAutoMoviePartSpace;

    /** Explicit deterministic seed overriding the enclosing stream for this child occurrence. */
    readonly seed?: number;

    /** Explicit named quantity overrides supplied to the child space in their declared units. */
    readonly values?: Readonly<Record<string, number>>;

    /** Typed expressions binding child space named quantities from the enclosing space draw. */
    readonly bindings?: Readonly<Record<string, IAutoMovieModelDeclaration.IExpression<string>>>;

    /**
     * Optional constant positive finite uniform scale factor applied to this child space's
     * local coordinates, layout, openings, ways, stations, light reaches, and placed uses
     * while preserving its parent placement frame, angles, keys, and world units. Nested
     * child and use factors multiply; absent defaults to `1`.
     *
     * @exclusiveMinimum 0
     */
    readonly scale?: number;

    /** Optional moving part and port whose motion carries this child space. */
    readonly ride?: IAutoMoviePartSpace.IRide;

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** Reference to a moving part and optional port carrying a child space. */
  export interface IRide {
    /** Occurrence path of the carrying part. */
    readonly part: readonly [string, ...string[]];

    /** Optional port name on the carrying part; defaults to the part's own frame. */
    readonly port?: string;
  }

  /** One named child space occurrence positioned by an explicit rigid frame in its parent space. */
  export interface IChildFramed extends IChildCommon {
    /** Child-to-parent rigid frame by quaternion, facing vectors or Euler turns. */
    readonly frame: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;

    /** Absent when positioned by an explicit rigid `frame`. */
    readonly place?: never;

    /** Absent when positioned as a single child space. */
    readonly repeat?: never;
  }

  /** One named child space occurrence positioned by an anchor of its parent or a sibling space. */
  export interface IChildPlaced extends IChildCommon {
    /** Child-to-parent placement by anchor (`on * offset * turn * inverse(by)`). */
    readonly place: IAutoMovieModelDeclaration.IBind<IAutoMovieEnvironmentPlace, string>;

    /** Absent when positioned by an explicit rigid `frame`. */
    readonly frame?: never;

    /** Absent when positioned as a single child space. */
    readonly repeat?: never;
  }

  /** Spatial relation arranging the keyed members of a repeated child space. */
  export type IChildRepeatRelation =
    | {
        /** Sequential chain where each member follows the previous surviving member (`$prev`). */
        readonly type: "chain";
        /** Optional frame or anchor placement of the first surviving member. */
        readonly first?: IAutoMoviePartDeclaredFrame | IAutoMovieEnvironmentPlace;
        /** Frame or anchor placement step applied from the previous surviving member. */
        readonly step: IAutoMoviePartDeclaredFrame | IAutoMovieEnvironmentPlace;
      }
    | {
        /** Spatial path along which repeated members are placed at regular spacing. */
        readonly type: "path";
        /** Curve or polyline along which members stand. */
        readonly path: IAutoMovieMotionSpatialPath;
        /** Optional arc-length spacing in metres between successive members. */
        readonly spacing?: number;
        /** Whether members stay upright on banked segments. */
        readonly level?: boolean;
      }
    | {
        /** Circular ring arrangement around an axis and center. */
        readonly type: "ring";
        /** Ring radius in metres. */
        readonly radius: number;
        /** Optional chord length in metres between successive members. */
        readonly chord?: number;
        /** Optional angular step in degrees between successive members. */
        readonly stepAngle?: number;
        /** Optional ring center in the parent space's frame. */
        readonly center?: IAutoMovieVector3;
        /** Ring axis perpendicular to the ring plane; defaults to `"y"`. */
        readonly axis?: "x" | "y" | "z";
        /** Whether the ring must close back onto its first member. */
        readonly closed?: boolean;
      }
    | {
        /** Regular 2D grid arrangement in the parent space's XZ plane. */
        readonly type: "grid";
        /** Number of columns per row. */
        readonly columns: number;
        /** Center-to-center step along +X in metres. */
        readonly stepX: number;
        /** Center-to-center step along +Z in metres. */
        readonly stepZ: number;
        /** Optional grid origin in the parent space's frame. */
        readonly origin?: IAutoMovieVector3;
      };

  /** Per-key override applied to one member of a repeated child space without disturbing siblings. */
  export interface IChildRepeatOverride {
    /** Optional replacement space declaration for this member key. */
    readonly space?: IAutoMoviePartSpace;

    /** Explicit deterministic seed overriding this member key's stream. */
    readonly seed?: number;

    /** Explicit named quantity overrides supplied to this member key in their declared units. */
    readonly values?: Readonly<Record<string, number>>;

    /** Typed expressions binding this member key's named quantities from the enclosing space draw. */
    readonly bindings?: Readonly<Record<string, IAutoMovieModelDeclaration.IExpression<string>>>;
  }

  /** Keyed repetition specification instantiating a child space across a relation. */
  export interface IChildRepeat {
    /** Explicit ordered member keys; removing one key leaves remaining members' paths and draws intact. */
    readonly keys?: readonly string[];

    /** Number of generated members when `keys` is absent. Zero produces no members. */
    readonly count?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Span length and spacing deriving member count as `floor(length / spacing)`. */
    readonly span?: IAutoMovieModelDeclaration.IBind<
      { readonly length: number; readonly spacing: number },
      string
    >;

    /** Optional prefix prepended to generated keys when `count` or `span` is used; defaults to `""`. */
    readonly keyPrefix?: string;

    /** Spatial relation arranging the surviving members in order. */
    readonly relation: IAutoMovieModelDeclaration.IBind<IChildRepeatRelation, string>;

    /** Optional per-key overrides keyed by literal member key. */
    readonly byKey?: Readonly<Record<string, IChildRepeatOverride>>;
  }

  /** One repeated child space group whose surviving members stand at `[...spacePath, name, key]`. */
  export interface IChildRepeated extends IChildCommon {
    /** Keyed repetition and spatial relation specification. */
    readonly repeat: IChildRepeat;

    /** Absent when positioned by a repetition relation. */
    readonly frame?: never;

    /** Absent when positioned by a repetition relation. */
    readonly place?: never;
  }

  /** One named child space occurrence or keyed repeated child group in its parent space's local frame. */
  export type IChild = IChildFramed | IChildPlaced | IChildRepeated;
}
