import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMoviePartDeclaredFrame } from "./IAutoMoviePartDeclaredFrame";

/**
 * Authored mounting frame on one kinematic link with optional radial mating bounds.
 *
 * Port `+Y` is the joint or mating axis and `+X` is the zero-angle tangent.
 */
export interface IAutoMoviePartPort {
  /** Local frame of the port on its owning link, with numeric fields bindable to draw quantities. */
  readonly frame: IAutoMovieModelDeclaration.IBind<
    IAutoMoviePartDeclaredFrame,
    string
  >;

  /** Accepted connection direction: incoming (`"base"`), outgoing (`"support"`), or `"both"`. */
  readonly accepts: "base" | "support" | "both";

  /** Optional radial mating specification and clearance interval in metres. Absent omits radial fit checks. */
  readonly fit?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartPort.IFit, string>;

  /**
   * Pin this edge of a yielding sheet along a fixed join. Omit to hold
   * only the port origin. An unjoined port imposes no hold.
   */
  readonly edgeRun?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartPort.IEdgeRun, string>;

  /** Draw choice conditions gating whether this port is declared. */
  readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
}

export namespace IAutoMoviePartPort {
  /** Closed line segment in port coordinates, in metres. */
  export interface IEdgeRun {
    readonly from: readonly [number, number, number];
    /** End distinct from the start. */
    readonly to: readonly [number, number, number];
  }

  /** Radial mating specification evaluated across a joined port pair. */
  export interface IFit {
    /** Specification identifier that both mated ports must match. */
    readonly spec: string;

    /**
     * Pilot or bore radius in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;

    /** Closed `[minimum, maximum]` clearance interval in metres for bore minus pilot radius. */
    readonly clearance: readonly [number, number];

    /**
     * Optional mating role of this port (`"pilot"` inner shaft/pin or `"bore"` outer socket/hole).
     * When both mated ports state a role, equal roles are a conflict and radial clearance is
     * measured as `bore.radius - pilot.radius` regardless of join `from`/`to` order. When absent,
     * legacy `to.radius - from.radius` order applies.
     */
    readonly role?: "pilot" | "bore";
  }
}
