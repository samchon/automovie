import type { IAutoMovieGarmentRing } from "../garment";
import type { IAutoMovieCountedGroup } from "../model/declaration/IAutoMovieCountedGroup";
import type { IAutoMovieModelBend } from "../model/declaration/IAutoMovieModelBend";
import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieModelDraw } from "../model/declaration/IAutoMovieModelDraw";
import type { IAutoMovieModelDrawing } from "../model/declaration/IAutoMovieModelDrawing";
import type { IAutoMovieModelPhysics } from "../model/declaration/IAutoMovieModelPhysics";
import type { IAutoMovieModelRig } from "../model/declaration/IAutoMovieModelRig";
import type { IAutoMovieRigSymmetry } from "../rig/IAutoMovieRigSymmetry";
import type { IAutoMoviePartAxis } from "./IAutoMoviePartAxis";
import type { IAutoMoviePartBall } from "./IAutoMoviePartBall";
import type { IAutoMoviePartBand } from "./IAutoMoviePartBand";
import type { IAutoMoviePartCage } from "./IAutoMoviePartCage";
import type { IAutoMoviePartCopy } from "./IAutoMoviePartCopy";
import type { IAutoMoviePartFixed } from "./IAutoMoviePartFixed";
import type { IAutoMoviePartGuide } from "./IAutoMoviePartGuide";
import type { IAutoMoviePartLaws } from "./IAutoMoviePartLaws";
import type { IAutoMoviePartLeaf } from "./IAutoMoviePartLeaf";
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
export interface IAutoMoviePartAssembly extends IAutoMoviePartLaws {
  readonly type: "assembly";

  /**
   * Sizes and choices of this assembly, resolved once per active occurrence
   * before selecting variants or binding children. An occurrence draw replaces
   * this draw and its bindings together. Without either draw, children read
   * the enclosing scope.
   */
  readonly draw?: IAutoMovieModelDraw;

  /**
   * Bind named quantities of this assembly's draw from the enclosing draw.
   * Evaluate each expression in the target quantity's declared unit, after
   * fixed inputs and before occurrence bindings and explicit values. Report
   * missing targets at their binding keys. Every key is a literal dimension
   * name, including `__proto__`. Omission or an empty map leaves the draw's
   * inputs unchanged.
   */
  readonly bindings?: Readonly<Record<string, IAutoMovieModelDeclaration.IExpression<string>>>;

  /**
   * Relative path of the mesh carrying the cloth. Omission combines the
   * active surface meshes in occurrence order, preserving face order
   * within each mesh. Keep this vertex order through fitting and drawing.
   */
  readonly wearerSurface?: string;

  /**
   * Named sections in this assembly's rest frame. Face ordinals address
   * the selected carrier surface before any reduction. An omitted or
   * empty map supplies no named sections. Report missing requested rings
   * and keep unrelated measurements available.
   */
  readonly wearerRings?: Readonly<Record<
    string,
    IAutoMovieModelDeclaration.IBind<IAutoMovieGarmentRing, string>
  >>;

  /** Local occurrence key in `uses` anchoring this assembly's root link. */
  readonly base: string;

  /** Named child occurrences, keyed by literal local occurrence name. */
  readonly uses: Readonly<Record<string, IAutoMoviePartUse>>;

  /** Named children and their shared references, expanded before joining the children. */
  readonly groups?: readonly IAutoMoviePartAssembly.IGroup[];

  /**
   * Local names of unrepeated child assemblies whose groups also publish their
   * ports, sites and controls here. This includes names forwarded by the child
   * and the hinge controls of undriven free bends added by a group. Per-copy
   * exports keep their prefixes. Explicit exports take precedence, and a
   * conflicting reference to the same name produces a finding.
   */
  readonly forwardGroups?: readonly string[];

  /**
   * Replacement drawings by concrete child leaf name. A group may supply the
   * drawing instead. Only one replacement per leaf may be active.
   */
  readonly childDrawings?: Readonly<Record<string, NonNullable<IAutoMoviePartLeaf["drawing"]>>>;

  /** Rigid and articulated structural joins between child occurrence ports. */
  readonly joins: Readonly<
    Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis | IAutoMoviePartBall>
  >;

  /** Public ports forwarded from child occurrences or expanded per course copy. */
  readonly ports?: Readonly<Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef>>;

  /**
   * Public controls published by this assembly: a forwarded child control reference,
   * a control on each course copy, a local joint key or a local channel name.
   * Groups and forwarded groups may publish additional controls.
   */
  readonly controls?: Readonly<Record<string, IAutoMoviePartAssembly.Control>>;

  /** Public usable sites forwarded from child occurrences or expanded per course copy. */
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
   * Closed webs over moving sectors, by a local name distinct from uses,
   * cages, webs and lines. Readers return them with the other webs.
   * Absent or empty, none.
   */
  readonly covers?: Readonly<
    Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartWeb.ICover, string>>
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
      IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef | IAutoMovieModelDeclaration.IBind<IAutoMoviePartBand, string>
    >
  >;

  /**
   * Mass of the whole assembly in kilograms, stated at most once across this assembly
   * and its active groups. It may name a drawn quantity in kilograms. What its measured
   * and dense parts leave, after charging uses with {@link IAutoMoviePartUse.densityFrom},
   * goes to the remaining `allocated` parts by their shares. Absent, the parts
   * alone give the mass and there is no residual to divide.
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
   * Straight leaves bent between supports, or leaves with a course bent
   * from one held place. Each leaf may occur at most once across this list
   * and the active groups.
   */
  readonly bends?: readonly (
    | IAutoMoviePartAssembly.IBend
    | IAutoMoviePartAssembly.IFreeBend
  )[];

  /**
   * Channels, couplings and further rig statements. They name local joints, channels and
   * public controls and sites of this assembly, never what a child keeps to itself.
   *
   * A coupling gives the law of a joint whose `drive` is `"follower"`. A brake is a coupling
   * that holds a joint while a channel lies in a range, and the joint keeps its coordinate.
   * Its numbers may name drawn quantities.
   */
  readonly rig?: IAutoMoviePartAssembly.IRig;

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
   * Allows mutually exclusive draw choices to supply alternative `base`, uses, joins, exported
   * ports, sites, boundaries, controls, bands, webs, lines, lights, seams, guides, outputs,
   * fragments or rig entries under the same public names without duplicating unchanged uses.
   * An empty list of conditions always holds. Active clauses that state the same
   * key or `base` produce a conflict. The first active declaration of a key stands.
   */
  readonly variants?: readonly IAutoMoviePartAssembly.IVariant[];
}

export namespace IAutoMoviePartAssembly {
  /** A counted sequence of child occurrences and their connections. */
  export interface IGroup extends IAutoMovieCountedGroup<IGroupBody> {
    /**
     * Unitless condition over constants and enclosing indices, evaluated before
     * checking the count. Zero skips the group. One or omission includes it.
     */
    readonly enabled?: IAutoMovieModelDeclaration.IExpression<IAutoMovieCountedGroup.Index>;
  }

  /** Declarations contributed together at one index. Child maps use local occurrence keys. */
  export interface IGroupBody
    extends Partial<Pick<
      IAutoMoviePartAssembly,
      | "uses"
      | "joins"
      | "ports"
      | "sites"
      | "controls"
      | "webs"
      | "covers"
      | "lines"
      | "totalKg"
      | "outputs"
      | "bends"
      | "childDrawings"
      | "fits"
      | "relations"
    >> {
    /** Inner sequences that can refer to this index. */
    readonly groups?: readonly IGroup[];

    /**
     * Append paths to `things` in group order, after the original entries.
     * Indices start at zero in the assembly's own `relations`, excluding
     * relations contributed by groups. A missing index gives a finding.
     * An initial empty list takes all its paths from groups.
     */
    readonly relationThings?: Readonly<Record<number, readonly string[]>>;

    /**
     * Append paths to `from` in the same order and at the same indices as
     * `relationThings`. A missing index or a relation other than `apart`
     * gives a finding. Naming each copy in both keeps the copies apart.
     */
    readonly relationFrom?: Readonly<Record<number, readonly string[]>>;

    /** New rig entries for the expanded children. */
    readonly rig?: Pick<IRig, "channels" | "couplings" | "symmetries" | "restPairs">;

    /** Additional members of a symmetry, keyed by its id. */
    readonly symmetries?: IAutoMovieCountedGroup.Symmetries;

    /** Named copies appended to each occurrence. */
    readonly copies?: Readonly<Record<string, readonly IAutoMoviePartCopy[]>>;

    /** Local use keys appended to each named cover's sectors, in order. */
    readonly coverParts?: Readonly<Record<string, IAutoMoviePartWeb.ICover["parts"]>>;

    /** Lines of places appended to each named web, in order. */
    readonly webLines?: Readonly<Record<
      string,
      IAutoMovieModelDeclaration.IBind<IAutoMoviePartWeb["lines"], string>
    >>;

    /** Ports added to each child by local port name. */
    readonly childPorts?: Readonly<Record<string, IAutoMoviePartLeaf["ports"]>>;

    /** Sites added to each child by local site name. */
    readonly childSites?: Readonly<Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>>>;

    /** Outer boundary entries appended in order by local name of an extruded child leaf. */
    readonly childOutlines?: NonNullable<IAutoMovieModelDeclaration.IGroupBody["outlines"]>;

    /**
     * Knots and arcs appended in order to every section of every loop of the
     * named child leaf's loft drawing, after applying any replacement drawing.
     */
    readonly childLoftOutlines?: Readonly<Record<
      string,
      IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ISection["outline"], string>
    >>;

    /** Additional hole outlines by local name of an extruded child leaf. */
    readonly childHoles?: IAutoMovieCountedGroup.Holes;

    /** Port positions in the child's local frame, keyed by child, zero-based form row and port. */
    readonly childFormPorts?: Readonly<Record<string, Readonly<Record<
      number,
      NonNullable<NonNullable<IAutoMoviePartLeaf["form"]>["rows"][number]["ports"]>
    >>>>;
  }

  /**
   * The rig of this assembly or of one of its selected variants.
   * Each `restPairs` entry names two public sites of this assembly at rest.
   * It imposes no relation on their motion.
   */
  export interface IRig extends IAutoMovieModelDeclaration.IBind<IAutoMovieModelRig, string> {
    /** Maps of the rig onto itself for the chosen dimensions. Absent, none. */
    readonly symmetries?: readonly ISymmetry[];
  }

  /** A symmetry that holds for some or all sizes of the assembly. */
  export interface ISymmetry extends IAutoMovieModelDeclaration.IBind<IAutoMovieRigSymmetry, string> {
    /**
     * Unitless condition in the assembly draw, read after choice selection.
     * Zero skips the entire map before binding its values or resolving its
     * references. One or omission proceeds to any `sameParts` condition.
     */
    readonly enabled?: IAutoMovieModelDeclaration.IExpression<string>;

    /**
     * Include the map only when both local uses are present and their
     * inputs match before placement. Compare child declarations and their
     * occurrence inputs, including nested joins and limits. Array order
     * matters. Record key order and the parent's mounting frames do not.
     * Omission requires no comparison.
     */
    readonly sameParts?: readonly [left: string, right: string];
  }

  /** A leaf that bends from one held place. */
  export interface IFreeBend {
    readonly form: "free";

    /** Key of an unrepeated solid leaf in `uses`. */
    readonly part: string;

    /**
     * A local joint or rig channel can drive the hinges together. Without
     * a driver, each hinge publishes its own control. Carried parts name
     * rigid sibling uses on the same mount.
     */
    readonly bend: IAutoMovieModelDeclaration.IBind<IFreeBend.ISpec, string>;
  }

  export namespace IFreeBend {
    /** Bend along the leaf's course, including a path or a solid loft. */
    export interface ISpec
      extends Omit<IAutoMovieModelBend, "part" | "stop" | "held"> {
      /**
       * Hold an end or a share of the bending length measured from its
       * start. Omission holds the last end. At a driven hinge the two
       * sides turn equally and oppositely, except on a wrap.
       *
       * @minimum 0
       * @maximum 1
       */
      readonly held?: "first" | "last" | number;

      /**
       * Divide the bending length into this many equal steps instead of
       * halving it. Each loft interval takes whole steps rounded up.
       * A wrap splits its seam between the first and last links.
       *
       * @type uint32
       * @minimum 2
       */
      readonly links?: number;

      /**
       * Divide `turn` by the number of links to set each hinge limit.
       * Without a stated count, round the length divided by `longest` up to
       * a whole number of links. Absent, `turn` is the sum over the hinges.
       */
      readonly turnPerLink?: boolean;
    }
  }

  /**
   * A span held at both ends and displaced at its middle. Its length stays the same.
   * Both ends stay on their line at rest and draw in equally. Ports and sites on
   * the span follow the portion that carries them.
   */
  export interface IBend {
    /**
     * Key in `uses` of one unrepeated solid leaf, from support to support.
     * Its course is the axis of a straight tube or oval, or the unique longest
     * side of a box. State any rigid extensions as separate leaves.
     */
    readonly part: string;

    /**
     * Local slide join carrying the leaf directly or through fixed joins.
     * It moves the middle perpendicular to the course, in metres from rest.
     * Several spans may follow the same slide.
     */
    readonly by: string;

    /**
     * Share of the middle's displacement at fraction `t` of the way along either
     * half from its support. Linear gives `t`, cubic gives `(3t - t³) / 2`.
     */
    readonly form: "linear" | "cubic";
  }

  /** Forwarded child reference optionally gated by draw choices. */
  export interface IRef extends IAutoMoviePartRef {
    /** Unitless condition in the assembly draw. One exports this entry, zero omits it. */
    readonly enabled?: IAutoMovieModelDeclaration.IExpression<string>;

    /** Draw choice conditions gating whether this entry applies. */
    readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
  }

  /**
   * Reference expanding every copy of a course-repeated child use (or nested course
   * sub-assembly) into public ports, sites, controls or rolling bands named
   * `${entryKey}${copyKey}` without a separator. Each keeps its own target.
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

    /** Unitless condition in the assembly draw. One exports this entry, zero omits it. */
    readonly enabled?: IAutoMovieModelDeclaration.IExpression<string>;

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

    /** Unitless condition in the assembly draw. One exports this control, zero omits it. */
    readonly enabled?: IAutoMovieModelDeclaration.IExpression<string>;

    /** Draw choice conditions gating whether this control applies. */
    readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
  }

  /** Local channel exported as a public control. */
  export interface IChannelControl {
    readonly channel: string;

    /** Unitless condition in the assembly draw. One exports this control, zero omits it. */
    readonly enabled?: IAutoMovieModelDeclaration.IExpression<string>;

    /** Draw choice conditions gating whether this control applies. */
    readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
  }

  /** Target of one public assembly control entry. */
  export type Control = IRef | ICourseRef | IJointControl | IChannelControl;

  /** Choice-gated assembly clauses merged into the enclosing assembly when `when` holds. */
  export interface IVariant
    extends Partial<
      Pick<
        IAutoMoviePartAssembly,
        | "base"
        | "uses"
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
