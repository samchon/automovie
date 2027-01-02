import type { IAutoMovieEntity } from "../entity/IAutoMovieEntity";
import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieAcousticMaterial } from "../material/AutoMovieAcousticMaterial";
import type { IAutoMovieImage } from "../material/IAutoMovieImage";
import type { IAutoMovieMaterial } from "../material/IAutoMovieMaterial";
import type { IAutoMovieMotionBranch } from "../motion/command/movement/IAutoMovieMotionBranch";
import type { IAutoMoviePhysicalHullFaces } from "../physics/IAutoMoviePhysicalHullFaces";
import type { IAutoMovieBodyContact } from "./IAutoMovieBodyContact";
import type { IAutoMovieBodyDrag } from "./IAutoMovieBodyDrag";
import type { IAutoMovieMeshGeometry } from "./IAutoMovieMeshGeometry";
import type { IAutoMovieModelPart } from "./IAutoMovieModelPart";
import type { IAutoMovieModelPlace } from "./IAutoMovieModelPlace";
import type { AutoMovieModelUnit } from "./declaration/AutoMovieModelUnit";
import type { IAutoMovieModelBand } from "./declaration/IAutoMovieModelBand";
import type { IAutoMovieModelFriction } from "./declaration/IAutoMovieModelFriction";
import type { IAutoMovieModelLine } from "./declaration/IAutoMovieModelLine";
import type { IAutoMovieModelSubstance } from "./declaration/IAutoMovieModelSubstance";
import type { IAutoMovieModelYield } from "./declaration/IAutoMovieModelYield";

/**
 * A declared model at rest, as the model compiler computes it.
 *
 * Every frame is in the model's space: metres, `+Y` up and `+Z` the front.
 *
 * @template Id The model's joint and site ids.
 * @template Dimension The family's dimensions.
 */
export interface IAutoMovieCompiledModel<
  Id extends string = string,
  Dimension extends string = string,
> {
  /** The family's name, such as `chair`, which findings carry. */
  archetype: string;

  /** Model id. */
  id: string;

  /** Readable name. */
  name: string;

  /** The parts at rest, with unit scale. */
  parts: IAutoMovieModelPart[];

  /** The convex cells by part id; a primitive or a drawn part has none. */
  cells: ReadonlyMap<string, IAutoMovieCompiledModel.ICell>;

  /**
   * Places at rest. A part model lists sites, including generated contact
   * sites. Read joint ids and coordinates from the prepared reader's `joints`.
   * Other declarations list joints, nested models' joints and sites, then sites.
   */
  affordances: (IAutoMovieModelPlace & { id: Id })[];

  /**
   * The links, masses and sites available to motion laws.
   *
   * A part model returns `null` even when articulated. Other declarations
   * supply them through the rig's `root` or ball joints. Without either,
   * they return `null` and still expose hinge and slider affordances and sites.
   */
  entity: IAutoMovieEntity | null;

  /** The materials the parts cite. */
  materials: IAutoMovieMaterial[];

  /** The images the materials sample, its nested models' included. */
  images: IAutoMovieImage[];

  /** Mass, its centre and its inertia, or `null` for a drawn-only model. */
  properties: IAutoMovieCompiledModel.IMassProperties | null;

  /** Each part's own mass, kilograms, by part id. */
  masses: Readonly<Record<string, number>>;

  /**
   * Static friction coefficient against the ground; `null` when the model does
   * not state what it rests on.
   */
  friction: number | null;

  /** Kinetic coefficient of the same pair; `null` when no source measured it. */
  kineticFriction: number | null;

  /** Identifier of the material of each part's surface, for the parts that state it. */
  surfaces: Readonly<Record<string, string>>;

  /**
   * Record of each material the model states itself, by identifier. Absent when it
   * names common materials only.
   */
  substances?: Readonly<Record<string, IAutoMovieModelSubstance>>;

  /** Each part's own measured friction pairs, for the parts that state them. */
  frictions: Readonly<Record<string, readonly IAutoMovieModelFriction[]>>;

  /** How each part gives way, for the parts that do. */
  yields: Readonly<Record<string, IAutoMovieModelYield>>;

  /** Identifier of the material the model is made of; `null` for a drawn-only model. */
  material: string | null;

  /** The class it sounds as when struck; absent for what is no struck solid. */
  acoustic?: AutoMovieAcousticMaterial;

  /** Measured normal restitution, 0 to 1; `null` when unknown. */
  restitution: number | null;

  /** Air drag in flight, or `null` for none. */
  drag: IAutoMovieBodyDrag | null;

  /** How it ends a flight against what it strikes, or `null` for none. */
  contact: IAutoMovieBodyContact | null;

  /** The sets of parts a hit breaks off. */
  fractures: readonly IAutoMovieCompiledModel.IFragment[];

  /** The lines laid again between their ends at every joint value. */
  spans: readonly IAutoMovieCompiledModel.ILine[];

  /** Compiled drawn-only webs anchored to moving links, evaluated per pose on demand (#8841). */
  readonly webs?: readonly IAutoMovieCompiledModel.IWeb[];

  /**
   * The beam every copy of a scattered `pattern` turns on in the wind, by part id:
   * its declared `stem` carrying, as `leaves`, the area of one copy before it
   * varies. A pattern without a stem has none.
   */
  stems: Readonly<Record<string, IAutoMovieMotionBranch>>;

  /**
   * Resolved values in their declared units. A part model keeps root names
   * local and prefixes nested names with their occurrence path and `/`.
   * Only active occurrences contribute. Omit unresolved dimensions.
   * A part model may supply its computed mass in kilograms when the root
   * has no `mass` dimension.
   */
  dimensions: Readonly<Partial<Record<Dimension, number>>>;

  /**
   * Bands, choices, figure sources and units under the same names as
   * `dimensions`. Qualify nested axes in both `models` and `figures`.
   */
  provenance: IAutoMovieCompiledModel.IProvenance<Dimension>;
}

/** What a compiled model is made of. */
export namespace IAutoMovieCompiledModel {
  /** Drawn-only surface anchored to moving links, with no solid, mass or contact (#8841). */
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

  /** One convex solid shared by appearance, mass and contact. */
  export interface ICell {
    /** Corners in the part's frame, metres. */
    readonly points: readonly IAutoMovieVector3[];

    /** The drawn closed surface, which the part carries too. */
    readonly geometry: IAutoMovieMeshGeometry;

    /** The faces of the corners' hull. */
    readonly hull: IAutoMoviePhysicalHullFaces.IHull;

    /** Volume, cubic metres. */
    readonly volume: number;

    /** Centre of volume in the part's frame, metres. */
    readonly centroid: IAutoMovieVector3;

    /** Principal central moments per unit mass, square metres. */
    readonly unit: IAutoMovieVector3;

    /** Rotation from the principal axes to the part's frame. */
    readonly inertiaRotation: IAutoMovieQuaternion;
  }

  /** Total mass, its centre and the inertia about it. */
  export interface IMassProperties {
    /** Total mass, kilograms. */
    mass: number;

    /** Centre of mass, metres. */
    centerOfMass: IAutoMovieVector3;

    /** Inertia tensor about the centre of mass along the model's axes, kg m². */
    inertia: IInertia;
  }

  /** The six entries of a symmetric inertia tensor, kg m². */
  export interface IInertia {
    /** Moment about X. */
    xx: number;

    /** Moment about Y. */
    yy: number;

    /** Moment about Z. */
    zz: number;

    /** The tensor's XY entry, minus the integral of `x y`. */
    xy: number;

    /** The tensor's XZ entry. */
    xz: number;

    /** The tensor's YZ entry. */
    yz: number;
  }

  /** Parts that leave together when a hit breaks the model. */
  export interface IFragment {
    /** Fragment id, unique in the model. */
    id: string;

    /** Ids of the model parts it takes. */
    parts: readonly string[];

    /** Ids of the sites the declaration names with it. */
    affordances?: readonly string[];
  }

  /** What strikes a model. */
  export interface IHit {
    /**
     * Kinetic energy, joules.
     *
     * @minimum 0
     */
    energy: number;

    /** Momentum in the model's space, kilogram metres per second. */
    momentum: IAutoMovieVector3;

    /**
     * The point struck, in the model's space, metres. Absent, the hit goes
     * through the centre of mass and turns nothing.
     */
    at?: IAutoMovieVector3;
  }

  /** A measured force that just moves a joint. */
  export interface IPull<Id extends string = string> {
    /**
     * The force, newtons, square to the line from the joint's axis to its site.
     *
     * @minimum 0
     */
    force: number;

    /** Id of the site it was measured at. */
    at: Id;
  }

  /**
   * What a hit leaves of a model: each piece in its place at rest, and the motion
   * they all leave with.
   */
  export interface ISplit<
    Id extends string = string,
    Dimension extends string = string,
  > {
    /** What stays, or `null` when every part leaves. */
    remainder: IAutoMovieCompiledModel<Id, Dimension> | null;

    /** The fragments, in declared order. */
    fragments: IPiece<Id, Dimension>[];

    /**
     * Ids of the parts with matter but no mass or density, in the order of the
     * model's parts. Each lies in its piece and adds nothing to the piece's mass.
     * Empty when every part is weighed.
     */
    unweighed: readonly string[];

    /**
     * Velocity of every piece's own centre of mass, the remainder's too, metres
     * per second, in the model's space.
     */
    velocity: IAutoMovieVector3;

    /**
     * Angular velocity of every piece, the remainder too, radians per second, in
     * the model's space.
     */
    angularVelocity: IAutoMovieVector3;
  }

  /** One fragment that leaves. */
  export interface IPiece<
    Id extends string = string,
    Dimension extends string = string,
  > {
    /** The fragment's id. */
    id: string;

    /** The fragment as a model. */
    model: IAutoMovieCompiledModel<Id, Dimension>;
  }

  /** A line between two ends. */
  export interface ILine {
    /** Id of the part that draws the line. */
    id: string;

    /** One end. */
    from: ILineEnd;

    /** The other end. */
    to: ILineEnd;

    /** What it passes between them, in order. Absent, it runs from one to the other. */
    through?: readonly ILinePass[];

    /** The free stretches that take its slack, counted from `from`. Absent, all do. */
    hangs?: readonly number[];

    /** Radius, metres, or `null` for a flat line. */
    radius: number | null;

    /**
     * The rectangle across a flat line, or `null` for a round one. `across` is a
     * unit direction in the frame of what `from` is fixed to: its part, its
     * affordance or the model itself.
     */
    section: IAutoMovieModelLine.ISection | null;

    /** Rest length, metres, or `null` for a line that is never slack. */
    length: number | null;

    /** What was measured of its matter, or `null` for a line that is only drawn. */
    matter: IAutoMovieModelLine.IMatter | null;

    /**
     * Greatest distance in metres by which its pieces may leave the curve in which it
     * hangs. Absent, none was stated.
     */
    deviation?: number;
  }

  /** A guide of a line, or a round body it runs over. */
  export interface ILinePass {
    /** The guide, or the centre of the body. */
    at: ILineEnd;

    /**
     * The body, or `null` for a guide. Its unit directions are in the frame of what
     * `at` is fixed to. Without an `axis` it is a sphere, and without a `side` the
     * line goes the shorter way round.
     */
    round: {
      radius: number;
      /** Additional radial clearance in metres. Even zero requests the check. */
      clearance?: number;
      axis: IAutoMovieVector3 | null;
      side: IAutoMovieVector3 | null;
      /** Friction at the surface carried by `at`. Absent, the line slides freely. */
      drive?: IAutoMovieModelLine.IDrive;
    } | null;
  }

  /** Where a line is made fast. */
  export type ILineEnd = ILinePartEnd | ILineAffordanceEnd;

  /** A point fixed to a part. */
  export interface ILinePartEnd {
    /** Discriminator. */
    type: "part";

    /** Id of the part, or `null` for the model itself. */
    part: string | null;

    /** The point in the part's frame, metres. */
    at: IAutoMovieVector3;

    /** A part's point is no affordance. */
    affordance?: never;

    /** Only an affordance holds a line inside its length. */
    overhang?: never;
  }

  /** The origin of an affordance. */
  export interface ILineAffordanceEnd {
    /** Discriminator. */
    type: "affordance";

    /** Id of the affordance. */
    affordance: string;

    /** An affordance is no part's point. */
    part?: never;

    /** The affordance gives the point. */
    at?: never;

    /**
     * Metres the line runs on beyond the affordance, whose `+X` then follows the
     * line.
     */
    overhang?: number;
  }

  /** Where the dimensions and choices came from. */
  export interface IProvenance<Dimension extends string = string> {
    /** The range of each dimension that was fixed by the author or drawn. */
    bands: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>;

    /** The selected option of each axis. */
    models: Readonly<Record<string, string>>;

    /** The axis whose option fixed a dimension. */
    figures: Readonly<Partial<Record<Dimension, string>>>;

    /** The declared unit of every dimension the family has. */
    units: Readonly<Partial<Record<Dimension, AutoMovieModelUnit>>>;
  }
}
