import type { IAutoMovieModelPlaceSurface } from "../model/IAutoMovieModelPlaceSurface";
import type { AutoMovieModelUnit } from "../model/declaration/AutoMovieModelUnit";
import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMoviePartPort } from "./IAutoMoviePartPort";

/**
 * Shared slot contract pairing a receiving slot's capability demand with the
 * caller's explicit name map.
 *
 * Used uniformly on both part-assembly slots and space/environment slots via
 * {@link IAutoMoviePartUse.slot}. A supplied model meets a slot demand through
 * an {@link IAutoMoviePartImport} (`type: "import"`), because only a part
 * publishes ports.
 *
 * A demand never resizes a filling, and names never match by similarity. A
 * filling missing a demanded mount stands at its own origin with a finding; a
 * filling missing a demanded site or control, or exceeding {@link IDemand.maxSize},
 * still stands beside its findings.
 */
export interface IAutoMoviePartSlot {
  /**
   * Capabilities required by the receiving slot (authored by the slot).
   * Absent, the slot imposes no capability or size demand.
   */
  readonly demand?: IAutoMoviePartSlot.IDemand;

  /**
   * Exact mapping from slot role names to the filling's published names
   * (authored by the caller filling the slot). Absent, each demanded slot name
   * resolves literally against the filling's published names of that kind.
   */
  readonly names?: IAutoMoviePartSlot.INames;
}

export namespace IAutoMoviePartSlot {
  /** Capability and size requirements declared by one receiving slot. */
  export interface IDemand {
    /**
     * Slot port role aligned to the receiving slot's frame. Absent, the filling
     * stands at its own origin without port alignment. When present and also
     * listed in {@link ports}, that port's {@link IPort.accepts} constraint
     * applies as well.
     */
    readonly mount?: string;

    /** Required public ports keyed by slot role name. */
    readonly ports?: Readonly<Record<string, IPort>>;

    /** Required public contact or passage sites keyed by slot role name. */
    readonly sites?: Readonly<Record<string, ISite>>;

    /** Required public controls keyed by slot role name. */
    readonly controls?: Readonly<Record<string, IControl>>;

    /**
     * Upper extent bounds in metres measured on the compiled filling as it
     * stands along the receiving slot's local axes. Absent axes are unbounded.
     * Numeric fields bind to enclosing draw quantities.
     */
    readonly maxSize?: IAutoMovieModelDeclaration.IBind<IMaxSize, string>;
  }

  /** Requirement on one demanded port. */
  export interface IPort {
    /**
     * Required connection direction (`"base"`, `"support"`, or `"both"`).
     * Absent admits any published port direction.
     */
    readonly accepts?: IAutoMoviePartPort["accepts"];
  }

  /** Requirement on one demanded site. */
  export interface ISite {
    /**
     * Required compiled surface kind (`"point"`, `"line"`, or `"patch"`).
     * Absent admits any published site surface.
     */
    readonly surface?: IAutoMovieModelPlaceSurface["type"];
  }

  /** Requirement on one demanded control. */
  export interface IControl {
    /**
     * Required measurement unit of the control (for example `"degrees"`, `"m"`,
     * or `""`). Absent admits any unit.
     */
    readonly unit?: AutoMovieModelUnit;
  }

  /**
   * Upper extent bounds in metres along the receiving slot's local axes.
   *
   * Measured on the compiled filling after applying its placement frame
   * relative to the slot; never resizes the filling.
   */
  export interface IMaxSize {
    /**
     * Maximum extent along the slot's local X axis in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly x?: number;

    /**
     * Maximum extent along the slot's local Y axis in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly y?: number;

    /**
     * Maximum extent along the slot's local Z axis in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly z?: number;
  }

  /**
   * Caller-authored mapping from slot role names to the filling's published
   * public names, separated by kind so equal names across kinds never clash.
   */
  export interface INames {
    /** Map from slot port role name to the filling's published port name. */
    readonly ports?: Readonly<Record<string, string>>;

    /** Map from slot site role name to the filling's published site name. */
    readonly sites?: Readonly<Record<string, string>>;

    /** Map from slot control role name to the filling's published control name. */
    readonly controls?: Readonly<Record<string, string>>;
  }
}
