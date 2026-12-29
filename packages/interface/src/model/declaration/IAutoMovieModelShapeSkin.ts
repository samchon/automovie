import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieKeyedChain } from "./IAutoMovieKeyedChain";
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
     * Vertices round each section. Absent, the fewest whose edges stay within a
     * millimetre of the widest section and turn at most 20 degrees from one to the
     * next.
     *
     * @type uint32
     * @multipleOf 4
     * @minimum 4
     */
    sides?: number;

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
     * Equal steps of angle from a dome's rim to its pole. Absent, the fewest that
     * stay within a millimetre of the dome and turn at most 20 degrees from one to
     * the next.
     *
     * @type uint32
     * @minimum 1
     */
    latitudes?: number;
  }

  /**
   * A tube along bars that meet end to end. Each bar's skin follows it alone and
   * passes to the next bar across their joint.
   *
   * The sections and weights stated at two neighbouring places change linearly
   * between them.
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
  export interface IBar extends IAutoMovieModelOvalSection {
    /** Id of a part that runs `from` one anchor `to` another, such as a strut. */
    part: string;
  }

  /** The length over which the skin leaves one part for the next. */
  export interface IBlend {
    /**
     * Metres from the joint to where the skin follows one part alone.
     *
     * The distance from the bar's axis to its skin sets a smooth heat-diffusion
     * weight slope across the joint.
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

  /** Explicit section and reach. */
  export type IJoint = IBlend &
    (Required<Pick<IAutoMovieModelOvalSection, "across" | "along">> |
      Required<Pick<IAutoMovieModelOvalSection, "perimeter" | "ratio">>);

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

  /** One oval or keyed-chain section and the parts its vertices follow. */
  export interface ISection extends IAutoMovieModelOvalSection {
    /** Optional stable identifier matching corresponding stations across sections. */
    readonly key?: string;

    /** Optional keyed 2D section chain replacing the oval cross-section. */
    readonly chain?: IAutoMovieKeyedChain;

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
   * Its vertices follow `bones` by the heat each gives the surface (Baran and
   * Popović 2007, "Automatic rigging and animation of 3D characters", section 4).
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
     */
    bones: readonly string[];
  }
}
