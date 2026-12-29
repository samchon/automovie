import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieInstancePrototypeDesign } from "../subject/IAutoMovieInstancePrototypeDesign";
import type { IAutoMovieInstanceVariation } from "../subject/IAutoMovieInstanceVariation";
import type { IAutoMovieModelLod } from "../subject/IAutoMovieModelLod";
import type { IAutoMoviePopulationBlock } from "./IAutoMoviePopulationBlock";
import type { IAutoMoviePopulationLayout } from "./IAutoMoviePopulationLayout";

/**
 * Many members of one or more models, stated by what is repeated, where each
 * stands and what differs from one to the next: a herd, a troop, a wood, a
 * street of lamps, the tiles of a roof or the debris on a beach.
 *
 * No member is stored. Each is regenerated from its slot and the seed.
 *
 * A population moves together as a unit where a shot has cues for it
 * (`IAutoMovieFormationMotion`), and one member differs from its unit by a cue
 * of its own (`IAutoMovieFormationSlotMotion`). Without a cue its members stay
 * in their places. A motion that the model repeats then plays on its own period
 * when it is done in place, as a lamp sways, and a gait waits for the way that a
 * unit goes.
 */
export interface IAutoMoviePopulationDesign {
  /** Stable non-blank id, unique in the production under portable case folding. */
  id: string;

  /** Model group that a member shows, the prototype `default` of weight one. */
  model: string;

  /**
   * Levels of detail of that group, finest first, in strictly descending
   * `minimumPixels` with 0 on the last. The order is not checked. Omitted or
   * empty draws `model` at every size.
   */
  lod?: IAutoMovieModelLod[];

  /** Other groups that a member may show, drawn by weight beside the default. */
  prototypes?: IAutoMovieInstancePrototypeDesign[];

  /**
   * How many members there are.
   *
   * @minimum 1
   * @multipleOf 1
   */
  count: number;

  /** Where the members stand in the frame of the population. */
  layout: IAutoMoviePopulationLayout;

  /**
   * Blocks of members in place of the one layout, each laid by its own and
   * placed in the frame of the population. Slots are numbered across the blocks
   * in order, and the counts sum to `count`.
   */
  blocks?: IAutoMoviePopulationBlock[];

  /** Origin of the population's frame in the world, metres. */
  anchor: IAutoMovieVector3;

  /** Heading of that frame in the world, degrees. */
  facingDeg: number;

  /**
   * Whether each member stands on the surfaces of the world. It then rises by the
   * height of the ground under it over that under the anchor. False when absent,
   * as for the tiles of a wall, which keep the level of their layout.
   */
  grounded?: boolean;

  /**
   * Share of the ground's normal that the up axis of a grounded member takes.
   * Absent and 0 keep it vertical, as a person stands on a slope; 1 sets it
   * square to the ground, as a car.
   *
   * @minimum 0
   * @maximum 1
   */
  lean?: number;

  /**
   * Seed of all that differs between the members.
   *
   * @minimum 0
   * @maximum 9007199254740991
   * @type int64
   */
  seed: number;

  /** What differs from member to member; they are alike when it is absent. */
  variation?: IAutoMovieInstanceVariation;

  /** Members that a node of the scene shows in place of the crowd. */
  heroes?: IAutoMoviePopulationDesign.IHero[];

  /**
   * Optional binding to an environment's declared seats, lanes, and ground
   * surfaces so crowd placements follow place edits automatically (#8817).
   */
  readonly place?: IAutoMoviePopulationDesign.IPlaceBinding;
}

/** Named shapes of `IAutoMoviePopulationDesign`. */
export namespace IAutoMoviePopulationDesign {
  /** One member that a node of the scene shows. */
  export interface IHero {
    /** Slot of the member, below the population's count and named once. */
    slot: number;

    /** Id of the node, unique among the heroes. */
    actor: string;

    /** Optional start second from which this hero replaces the crowd slot (#8817). */
    readonly from?: number;

    /** Optional end second until which this hero replaces the crowd slot (#8817). */
    readonly to?: number;
  }

  /** Binding from a population to seats, lanes, and ground of a declared place (#8817). */
  export interface IPlaceBinding {
    /** Environment declaration id supplying the target seats, lanes, and ground. */
    readonly environment: string;
    /** Named seat or station anchor paths to occupy in order. */
    readonly sites?: readonly (readonly [string, ...string[]])[];
    /** Named route or lane paths along which members stand or move. */
    readonly lanes?: readonly (readonly [string, ...string[]])[];
    /** Whether member elevations sample the place's compiled ground and floors. */
    readonly ground?: boolean;
    /** Optional target occupancy share in `[0, 1]` across available sites or area (#8817). */
    readonly share?: number;
    /** Optional target areal density in members per square metre (#8817). */
    readonly density?: number;
    /** Optional region path scoping where members are placed (#8817). */
    readonly region?: readonly [string, ...string[]];
    /** Optional named areas or sites kept clear of placed members (#8817). */
    readonly clearAreas?: readonly (readonly [string, ...string[]])[];
    /** Optional instant in seconds at which moving boundary gaps are sampled (#8817). */
    readonly gapInstant?: number;
  }
}
