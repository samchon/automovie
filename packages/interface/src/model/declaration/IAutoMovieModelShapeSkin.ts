import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelLengthShare } from "./IAutoMovieModelLengthShare";
import type { IAutoMovieModelOvalSection } from "./IAutoMovieModelOvalSection";

/**
 * One drawn surface over other parts of the model, whose vertices follow those
 * parts as joints move them: an animal's coat over the bars of its limbs, a
 * shrub's crown over its stems.
 *
 * It has no mass and no collider, and no connection or joint names it. Make the
 * parts it covers transparent.
 */
export interface IAutoMovieModelShapeSkin {
  /** Discriminator. */
  type: "skin";

  /**
   * The closed pieces that make up the surface.
   *
   * @minItems 1
   */
  tubes: readonly (
    | IAutoMovieModelShapeSkin.IChain
    | IAutoMovieModelShapeSkin.ISections
    | IAutoMovieModelShapeSkin.ICover
  )[];
}

/** Pieces of a skin and what their vertices follow. */
export namespace IAutoMovieModelShapeSkin {
  /** The closure and sampling both kinds of tube share. */
  export interface ITube {
    /**
     * Vertices round each section.
     *
     * @type uint32
     * @multipleOf 4
     * @minimum 4
     */
    sides: number;

    /**
     * Depth of the dome beyond the first section, metres or a share of the tube's
     * length through its sections; flat when absent.
     */
    start?: number | IAutoMovieModelLengthShare;

    /**
     * Depth of the dome beyond the last section, metres or a share of the tube's
     * length through its sections; flat when absent.
     */
    end?: number | IAutoMovieModelLengthShare;

    /**
     * Equal steps of angle from a dome's rim to its pole; 4 when absent, as the
     * `capSegments` of three.js `CapsuleGeometry`.
     *
     * @type uint32
     * @minimum 1
     */
    latitudes?: number;
  }

  /** An oval section of the tube. */
  export interface IOval extends IAutoMovieModelOvalSection {}

  /**
   * A tube along bars that meet end to end. Each bar's skin follows it alone and
   * passes to the next bar across their joint.
   *
   * The joints and the bars form the skeleton of Blender's skin modifier
   * (`MOD_skin.cc`): the sections and weights stated at two neighbouring places
   * change linearly between them (`subdivide_base`).
   */
  export interface IChain extends ITube {
    /** Discriminator. */
    type: "chain";

    /**
     * The bars in order, with the skin's section on each.
     *
     * @minItems 1
     */
    bars: readonly IBar[];

    /** How the skin passes from each bar to the next, one fewer than `bars`. */
    joints?: readonly IJoint[];

    /** What the first end passes into, such as the body a limb hangs from. */
    before?: IFirst;

    /** What the last end passes into. */
    after?: IEnd;
  }

  /** The skin's section on one bar. */
  export interface IBar extends IOval {
    /** Id of a part that runs `from` one anchor `to` another, such as a strut. */
    part: string;
  }

  /** The length over which the skin leaves one part for the next. */
  export interface IBlend {
    /**
     * Metres from the joint to where the skin follows one part alone.
     *
     * The distance from the bar's axis to its skin gives the weight the same
     * slope at the joint as the heat weights of Pinocchio's `attachment.cpp`.
     *
     * @exclusiveMinimum 0
     */
    reach: number;

    /**
     * Equal steps from the joint to either end of the reach, each with its own
     * section.
     *
     * @type uint32
     * @minimum 1
     */
    steps: number;
  }

  /**
   * The joint of two bars, with the skin's section at its centre. Without a
   * section it takes, on each axis, the larger of its two bars', as a limb's
   * joint holds both; without a reach it blends over the least half-width of
   * either bar.
   */
  export interface IJoint extends Omit<IBlend, "reach">, IOval {
    /**
     * Metres from the joint to where the skin follows one bar alone; the least
     * half-width of either bar when absent.
     *
     * @exclusiveMinimum 0
     */
    reach?: number;
  }

  /**
   * The joint of an end bar with a part outside the chain. The skin follows both
   * by half at the joint.
   */
  export interface IEnd extends IBlend {
    /** The part. */
    part: string;
  }

  /** The joint of the first bar with the part before it. */
  export interface IFirst extends IEnd {
    /**
     * Starts the tube inside a body, so that its open end stays hidden. The
     * section at the joint then lies square to the first bar.
     */
    within?: IWithin;
  }

  /** The buried end of a tube. */
  export interface IWithin {
    /**
     * The body, a part that runs `from` one anchor `to` another. The buried
     * section follows it alone.
     */
    part: string;

    /**
     * How far the buried section lies from the joint toward the nearest point of
     * the body's axis, metres; on that point when the axis is nearer.
     *
     * @exclusiveMinimum 0
     */
    depth: number;
  }

  /** A tube through stated sections. */
  export interface ISections extends ITube {
    /** Discriminator. */
    type: "sections";

    /**
     * The sections from one end to the other.
     *
     * @minItems 2
     */
    sections: readonly ISection[];
  }

  /** One oval section and the parts its vertices follow. */
  export interface ISection extends IOval {
    /** The section's centre; its orientation is ignored. */
    at: IAutoMovieModelAnchor;

    /**
     * The section plane's normal in the model's axes at rest. When absent, the
     * section lies square to the tube, and at a bend on the bisecting plane.
     */
    normal?: IAutoMovieVector3;

    /**
     * The parts the section's vertices follow, with weights that sum to one.
     *
     * @minItems 1
     * @maxItems 4
     */
    influences: readonly IInfluence[];
  }

  /** A part's hold on a section. */
  export interface IInfluence {
    /** The part's id. */
    part: string;

    /**
     * Its weight.
     *
     * @minimum 0
     * @maximum 1
     */
    weight: number;
  }

  /**
   * A surface drawn taut over several solids, the convex hull of their corners:
   * a crown over its sectors.
   *
   * Its vertices follow `bones` by the heat each gives the surface, as Baran and
   * Popović weigh a skin in Pinocchio's `attachment.cpp`.
   */
  export interface ICover {
    /** Discriminator. */
    type: "cover";

    /**
     * Ids of the solids it covers, each with flat faces.
     *
     * @minItems 1
     */
    parts: readonly string[];

    /**
     * Ids of the parts it follows, each running `from` one anchor `to` another,
     * such as the stems that carry the solids.
     *
     * @minItems 1
     * @maxItems 4
     */
    bones: readonly string[];
  }
}
