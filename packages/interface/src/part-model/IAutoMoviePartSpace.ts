import type { IAutoMovieCompilerLocation } from "../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieEnvironmentCarrier } from "../environment/declaration/IAutoMovieEnvironmentCarrier";
import type { IAutoMovieEnvironmentControlLimit } from "../environment/declaration/IAutoMovieEnvironmentControlLimit";
import type { IAutoMovieEnvironmentDeclaration } from "../environment/declaration/IAutoMovieEnvironmentDeclaration";
import type { IAutoMovieEnvironmentEntry } from "../environment/declaration/IAutoMovieEnvironmentEntry";
import type { IAutoMovieEnvironmentPlace } from "../environment/declaration/IAutoMovieEnvironmentPlace";
import type { IAutoMovieEnvironmentSight } from "../environment/declaration/IAutoMovieEnvironmentSight";
import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieModelDraw } from "../model/declaration/IAutoMovieModelDraw";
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

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** One named child space occurrence positioned by an explicit rigid frame in its parent space. */
  export interface IChildFramed extends IChildCommon {
    /** Child-to-parent rigid frame by quaternion, facing vectors or Euler turns. */
    readonly frame: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;

    /** Absent when positioned by an explicit rigid `frame`. */
    readonly place?: never;
  }

  /** One named child space occurrence positioned by an anchor of its parent or a sibling space. */
  export interface IChildPlaced extends IChildCommon {
    /** Child-to-parent placement by anchor (`on * offset * turn * inverse(by)`). */
    readonly place: IAutoMovieModelDeclaration.IBind<IAutoMovieEnvironmentPlace, string>;

    /** Absent when positioned by an anchor `place`. */
    readonly frame?: never;
  }

  /** One named child space occurrence positioned in its parent space's local frame. */
  export type IChild = IChildFramed | IChildPlaced;
}
