import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieModelPhysics } from "../model/declaration/IAutoMovieModelPhysics";
import type { IAutoMovieModelRig } from "../model/declaration/IAutoMovieModelRig";
import type { IAutoMoviePartAxis } from "./IAutoMoviePartAxis";
import type { IAutoMoviePartBall } from "./IAutoMoviePartBall";
import type { IAutoMoviePartBand } from "./IAutoMoviePartBand";
import type { IAutoMoviePartCage } from "./IAutoMoviePartCage";
import type { IAutoMoviePartFixed } from "./IAutoMoviePartFixed";
import type { IAutoMoviePartGuide } from "./IAutoMoviePartGuide";
import type { IAutoMoviePartLight } from "./IAutoMoviePartLight";
import type { IAutoMoviePartLine } from "./IAutoMoviePartLine";
import type { IAutoMoviePartOutput } from "./IAutoMoviePartOutput";
import type { IAutoMoviePartRef } from "./IAutoMoviePartRef";
import type { IAutoMoviePartSeam } from "./IAutoMoviePartSeam";
import type { IAutoMoviePartUse } from "./IAutoMoviePartUse";
import type { IAutoMoviePartWeb } from "./IAutoMoviePartWeb";

/**
 * Reusable assembly joining named child part occurrences and exposing explicit public maps.
 */
export interface IAutoMoviePartAssembly {
  readonly type: "assembly";

  /** Local occurrence key in `uses` anchoring this assembly's root link. */
  readonly base: string;

  /** Named child occurrences, keyed by literal local occurrence name. */
  readonly uses: Readonly<Record<string, IAutoMoviePartUse>>;

  /** Rigid and articulated structural joins between child occurrence ports. */
  readonly joins: Readonly<
    Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis | IAutoMoviePartBall>
  >;

  /** Public ports forwarded from child occurrences or expanded per course copy. Absent exposes no ports. */
  readonly ports?: Readonly<Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef>>;

  /**
   * Public controls published by this assembly: a forwarded child control reference,
   * a local joint key, or a local channel name. Absent exposes no controls.
   */
  readonly controls?: Readonly<Record<string, IAutoMoviePartAssembly.Control>>;

  /** Public usable sites forwarded from child occurrences or expanded per course copy. Absent exposes no sites. */
  readonly sites?: Readonly<Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef>>;

  /** Public visual boundaries forwarded from child occurrences. Absent exposes no boundaries. */
  readonly boundaries?: Readonly<Record<string, IAutoMoviePartAssembly.IRef>>;

  /** Visual surface-join requests between child occurrence boundaries. Absent keeps surfaces separate. */
  readonly seams?: readonly IAutoMoviePartSeam[];

  /**
   * Static subdivision surfaces by nonempty local name, distinct from child
   * uses, webs and lines. Each cage draws one connected mesh that follows
   * the root link of this occurrence. Omission or an empty map adds no surfaces.
   */
  readonly cages?: Readonly<Record<string, IAutoMoviePartCage>>;

  /**
   * Drawn surfaces that span children which move against each other, by a name that no use
   * has. Absent, none.
   */
  readonly webs?: Readonly<
    Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartWeb, string>>
  >;

  /**
   * Round or flat lines routed between child occurrence ports that can move against each
   * other, by a local name that no use has. Absent, none.
   */
  readonly lines?: Readonly<
    Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLine, string>>
  >;

  /**
   * Lights mounted on child occurrence ports, by a local light id referenced by `outputs`.
   * Absent, none.
   */
  readonly lights?: Readonly<
    Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLight, string>>
  >;

  /**
   * Surfaces that can roll, by public name: a forwarded band of a direct child, which keeps
   * its source, axis and material, or one stated here. Absent, nothing here can roll.
   */
  readonly bands?: Readonly<
    Record<
      string,
      IAutoMoviePartAssembly.IRef | IAutoMovieModelDeclaration.IBind<IAutoMoviePartBand, string>
    >
  >;

  /**
   * Mass of the whole assembly in kilograms. What its measured and dense parts leave of it
   * goes to the `allocated` ones by their shares. Absent, the parts alone give the mass, and
   * an `allocated` part has nothing to take from. It may name a drawn quantity in kilograms.
   *
   * @exclusiveMinimum 0
   */
  readonly totalKg?: IAutoMovieModelDeclaration.IExpression<string>;

  /**
   * A measured point of balance. It divides what `totalKg` leaves to the `allocated` parts
   * between two groups of uses, by the law of the lever. Absent, their shares and volumes
   * alone divide it.
   */
  readonly balance?: IAutoMoviePartAssembly.IBalance;

  /**
   * How the thing flies, rebounds and ends a flight, measured as a whole. It counts for the
   * part that is the root of a model. A part that another one uses does not fly alone, and
   * its statement is not read there unless forwarded by an {@link IAutoMoviePartAssembly.IFlightRef}.
   * Absent, each is unknown.
   */
  readonly flight?:
    | IAutoMovieModelDeclaration.IBind<
        Pick<IAutoMovieModelPhysics, "drag" | "restitution" | "outcome">,
        string
      >
    | IAutoMoviePartAssembly.IFlightRef;

  /** Pairs of ports that the joints must keep together. Absent, none is checked. */
  readonly guides?: readonly IAutoMoviePartGuide[];

  /**
   * Channels, couplings and further rig statements. They name local joints, channels and
   * public controls and sites of this assembly, never what a child keeps to itself.
   *
   * A coupling gives the law of a joint whose `drive` is `"follower"`. A brake is a coupling
   * that holds a joint while a channel lies in a range, and the joint keeps its coordinate.
   * Its numbers may name drawn quantities.
   */
  readonly rig?: IAutoMovieModelDeclaration.IBind<IAutoMovieModelRig, string>;

  /** What local channels move in the picture, including part-level look channels. Absent, a channel moves only its own morphs. */
  readonly outputs?: readonly IAutoMoviePartOutput[];

  /**
   * Groups of child uses that leave together when a hit reaches `flight.outcome.fracture`.
   * Absent, nothing breaks into fragments.
   */
  readonly fragments?: readonly IAutoMoviePartAssembly.IFragment[];

  /**
   * Choice-gated assembly clauses merged when their `when` condition holds during binding.
   *
   * Allows mutually exclusive draw choices to supply alternative `base`, joins, exported
   * ports, sites, boundaries, controls, bands, webs, lines, lights, seams, guides, outputs,
   * fragments or rig entries under the same public names without duplicating unchanged uses.
   * Active clauses that state the same key or `base` produce a conflict.
   */
  readonly variants?: readonly IAutoMoviePartAssembly.IVariant[];
}

export namespace IAutoMoviePartAssembly {
  /** Forwarded child reference optionally gated by draw choices. */
  export interface IRef extends IAutoMoviePartRef {
    /** Draw choice conditions gating whether this entry applies. */
    readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
  }

  /**
   * Reference expanding every copy of a course-repeated child use (or nested course
   * sub-assembly) into public ports or sites named `${entryKey}${copyKey}` without a separator.
   */
  export interface ICourseRef {
    /** Local occurrence key in the enclosing assembly's `uses` map. */
    readonly use: string;

    /**
     * Public export name on each copy of `use`, or exported prefix when forwarding an
     * already copy-expanded child assembly.
     */
    readonly name: string;

    /** Expands once per copy of `use`, publishing `${entryKey}${copyKey}`. */
    readonly each: "copy";

    /** Mutually exclusive with `each: "copy"`. */
    readonly key?: never;

    /** Draw choice conditions gating whether this entry applies. */
    readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
  }

  /**
   * Child uses that leave together when a hit reaches `flight.outcome.fracture`.
   */
  export interface IFragment {
    /** Fragment id, unique in the assembly. */
    readonly id: string;

    /**
     * Local keys in `uses`, `{ use, key }` for a specific copy, or `{ use, fragment }`
     * forwarding a fragment published by a child assembly; each part belongs to at most one
     * fragment.
     *
     * @minItems 1
     */
    readonly uses: readonly (string | IFragmentUse | IFragmentRef)[];

    /**
     * Breaks the referenced `pattern` leaf uses into their loose solids (`loose` copies of
     * a `pattern`), each leaving alone under its fragment id and ordinal. Takes no `sites`.
     */
    readonly each?: "loose";

    /** Public sites that leave with this fragment. */
    readonly sites?: readonly string[];

    /** Draw choice conditions gating whether this fragment applies. */
    readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
  }

  /** One copy of a repeated child use named by a fragment. */
  export interface IFragmentUse {
    /** Local occurrence key in the enclosing assembly's `uses` map. */
    readonly use: string;

    /** Explicit copy key within that repeated use. */
    readonly key: string;
  }

  /** A flight specification forwarded from a direct child occurrence. */
  export interface IFlightRef {
    /** Local occurrence key in the enclosing assembly's `uses` map. */
    readonly use: string;

    /** Explicit copy key when {@link use} is a repeated occurrence. Absent for a single use. */
    readonly key?: string;
  }

  /** A fragment published by a direct child assembly, forwarded by name. */
  export interface IFragmentRef {
    /** Local occurrence key in the enclosing assembly's `uses` map. */
    readonly use: string;

    /** Explicit copy key when {@link use} is a repeated occurrence. Absent for a single use. */
    readonly key?: string;

    /** Fragment id published by that child assembly. */
    readonly fragment: string;
  }
  /**
   * A measured plane that the centre of mass of the whole assembly lies in, with its joints
   * at rest. Within a group the mass goes by `share` or by volume. Where no split brings the
   * centre there, the nearest one is taken, with a finding.
   */
  export interface IBalance {
    /** A port of a child. The plane stands square to its `+Y`. */
    readonly at: IAutoMoviePartRef;

    /** How far from the port the plane lies toward that `+Y`, metres. Absent, at the port. */
    readonly offset?: IAutoMovieModelDeclaration.IExpression<string>;

    /**
     * Keys in `uses` of one group. All others form the second.
     *
     * @minItems 1
     */
    readonly against: readonly string[];
  }

  /** Local joint exported as a public control. */
  export interface IJointControl {
    readonly joint: string;

    /** Coordinate axis of a multi-freedom ball join (`"x"`, `"y"`, or `"twist"`). */
    readonly axis?: "x" | "y" | "twist";

    /** Draw choice conditions gating whether this control applies. */
    readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
  }

  /** Local channel exported as a public control. */
  export interface IChannelControl {
    readonly channel: string;

    /** Draw choice conditions gating whether this control applies. */
    readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
  }

  /** Target of one public assembly control entry. */
  export type Control = IRef | IJointControl | IChannelControl;

  /** Choice-gated assembly clauses merged into the enclosing assembly when `when` holds. */
  export interface IVariant
    extends Partial<
      Pick<
        IAutoMoviePartAssembly,
        | "base"
        | "balance"
        | "joins"
        | "ports"
        | "controls"
        | "sites"
        | "boundaries"
        | "seams"
        | "webs"
        | "lines"
        | "lights"
        | "bands"
        | "guides"
        | "rig"
        | "outputs"
        | "fragments"
      >
    > {
    /** Draw choice conditions gating whether this variant's clauses apply. */
    readonly when: NonNullable<IAutoMovieModelDeclaration.IOccurrence["when"]>;
  }
}
