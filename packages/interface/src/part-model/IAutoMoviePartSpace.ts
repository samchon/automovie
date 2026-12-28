import type { IAutoMovieCompilerLocation } from "../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieEnvironmentCarrier } from "../environment/declaration/IAutoMovieEnvironmentCarrier";
import type { IAutoMovieEnvironmentDeclaration } from "../environment/declaration/IAutoMovieEnvironmentDeclaration";
import type { IAutoMoviePartDeclaredFrame } from "./IAutoMoviePartDeclaredFrame";
import type { IAutoMoviePartOpening } from "./IAutoMoviePartOpening";
import type { IAutoMoviePartPlacement } from "./IAutoMoviePartPlacement";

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
   * Absent for a bare space. Nest spaces through `children` here. A layout's
   * own `space` is unsupported and reported separately from its valid entries.
   */
  readonly layout?: IAutoMovieEnvironmentDeclaration;

  /** Named part occurrences placed directly in this space's local frame. */
  readonly places: readonly IAutoMoviePartPlacement[];

  /** Ways in this space's frame. Cars and waiting platforms are ordinary named placements. */
  readonly ways?: readonly IAutoMoviePartSpace.IWay[];

  /** Wall opening installations consuming bare openings in `layout`. Absent or empty declares none. */
  readonly openings?: readonly IAutoMoviePartOpening[];

  /** Named child spaces instantiated in this space's local frame. Absent or empty declares none. */
  readonly children?: readonly IAutoMoviePartSpace.IChild[];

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

  /** One named child space occurrence positioned in its parent space's local frame. */
  export interface IChild {
    /** Literal child name unique among sibling children, prefixed onto nested placement and opening paths. */
    readonly name: string;

    /** Child-to-parent rigid frame by quaternion, facing vectors or Euler turns. */
    readonly frame: IAutoMoviePartDeclaredFrame;

    /** Nested space declaration instantiated at `frame`. */
    readonly space: IAutoMoviePartSpace;

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }
}
