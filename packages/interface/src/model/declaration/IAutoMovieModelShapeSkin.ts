import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * One unbroken surface over other parts of the model, whose vertices follow
 * those parts as joints move them: an animal's coat over the bars of its limbs.
 *
 * It has no mass and no collider, and no connection or joint names it. Make the
 * parts it covers transparent.
 */
export interface IAutoMovieModelShapeSkin {
  /** Discriminator. */
  type: "skin";

  /** The closed oval tubes that make up the surface. */
  tubes: readonly (
    | IAutoMovieModelShapeSkin.IChain
    | IAutoMovieModelShapeSkin.ISections
  )[];
}

/** Tubes of a skin and what their sections follow. */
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

    /** Depth of the dome beyond the first section, metres; flat when absent. */
    start?: number;

    /** Depth of the dome beyond the last section, metres; flat when absent. */
    end?: number;
  }

  /**
   * A tube along struts that meet end to end. Each strut's skin follows it alone
   * and blends into the next one across their joint.
   */
  export interface IChain extends ITube {
    /** Discriminator. */
    type: "chain";

    /**
     * The struts in order, with the skin's section on each.
     *
     * @minItems 1
     */
    bars: readonly IBar[];

    /** A part the first end blends into, such as the body a limb hangs from. */
    before?: string;

    /** A part the last end blends into. */
    after?: string;
  }

  /** The skin's oval section on one strut. */
  export interface IBar {
    /** The strut's part id. */
    part: string;

    /**
     * Semi-axis along the model's lateral X, metres.
     *
     * @exclusiveMinimum 0
     */
    across: number;

    /**
     * Semi-axis square to the strut and to `across`, metres.
     *
     * @exclusiveMinimum 0
     */
    along: number;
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
  export interface ISection {
    /** The section's centre; its orientation is ignored. */
    at: IAutoMovieModelAnchor;

    /**
     * The section plane's normal in the model's axes at rest; absent, the
     * section lies square to the tube.
     */
    normal?: IAutoMovieVector3;

    /**
     * Semi-axis along the model's lateral X, metres.
     *
     * @exclusiveMinimum 0
     */
    across: number;

    /**
     * Semi-axis square to the tube and to `across`, metres.
     *
     * @exclusiveMinimum 0
     */
    along: number;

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
}
