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
 * filling missing the receiving mount stands at its own origin with a finding. A
 * filling missing a demanded site or control, or exceeding {@link IDemand.maxSize},
 * still stands beside its findings.
 */
export interface IAutoMoviePartSlot {
  /**
   * Constraints retained when a filling with its own slot is mounted again.
   * Keep each demand with its original role map, oldest first. Check each
   * in order before the receiving demand, including on a registered root.
   * Omission and an empty list both mean no earlier constraints.
   */
  readonly prior?: readonly IAutoMoviePartSlot.IConstraint[];

  /**
   * Capabilities required by the receiving slot (authored by the slot).
   * Absent, only earlier constraints apply and the filling keeps its origin.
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
  /** Requirements from one earlier slot, checked against the same filling. */
  export interface IConstraint {
    /**
     * A prior mount must exist but only the receiving mount aligns the filling.
     * Bind each limit in its original scope. Measure all extents in the
     * resulting receiving frame.
     */
    readonly demand: IDemand;

    /**
     * Role mapping at the time of this demand. Omitted roles resolve literally.
     * This map neither inherits nor changes the receiving slot's public names.
     */
    readonly names?: INames;
  }

  /** Capability and size requirements declared by one slot. */
  export interface IDemand {
    /**
     * Required port role. In the receiving demand this aligns the filling to
     * the slot frame. If omitted there, the filling stands at its own origin.
     * In an earlier constraint this only requires the port to exist. When
     * also listed in {@link ports}, its {@link IPort.accepts} applies as well.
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
     * Resolve each dimension in the enclosing draw first. Only an absent
     * name uses the filling's own bound quantity, including at a registered
     * root. Take the value and unit from the same scope. A unit mismatch
     * in the enclosing draw is an error even if a local quantity would fit.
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

    /**
     * Map each site role to a published site of the filling. A joint alone
     * cannot supply a site. A role sharing a joint's name preserves that
     * joint and every site's attachment to it.
     */
    readonly sites?: Readonly<Record<string, string>>;

    /** Map from slot control role name to the filling's published control name. */
    readonly controls?: Readonly<Record<string, string>>;
  }
}
