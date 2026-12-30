import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieRig } from "../../rig/IAutoMovieRig";
import type { IAutoMovieDirections } from "../term/IAutoMovieDirections";
import type { IAutoMovieResolvedCoordinate } from "./IAutoMovieResolvedCoordinate";
import type { IAutoMovieResolvedLink } from "./IAutoMovieResolvedLink";
import type { IAutoMovieResolvedSite } from "./IAutoMovieResolvedSite";

/**
 * A rig that was admitted, with numbers in place of names.
 *
 * Lists are in an order in which a parent stands before its children. Numbers
 * count from 0 in these lists, and -1 means none.
 */
export interface IAutoMovieResolvedRig {
  /** The rig as it was declared. What could not be read is changed or left out in it. */
  readonly rig: IAutoMovieRig;

  /**
   * Digest of the rig without its source positions. Two rigs share it only when every number
   * means the same in both, so a body whose links were left out or given back has another one.
   */
  readonly digest: string;

  /**
   * Digest of the full rig without measurements of how far the drawing extends
   * beyond the solids. Used only to carry state across a change of clearance.
   * Absent, the full digest already describes this structure.
   */
  readonly structure?: string;

  /** The links from the root outward. */
  readonly links: readonly IAutoMovieResolvedLink[];

  /** All coordinates: those of the joints in order of the links, then channels. */
  readonly coordinates: readonly IAutoMovieResolvedCoordinate[];

  /** The sites in the order of the rig. */
  readonly sites: readonly IAutoMovieResolvedSite[];

  /** Corresponding sites at rest in declaration order. Absent when none are stated. */
  readonly restPairs?: readonly IAutoMovieResolvedRig.IRestPair[];

  /** The shares in the order of the rig, each as its coordinates. */
  readonly shares: readonly IAutoMovieResolvedRig.IShare[];

  /** The couplings in the order of the rig. */
  readonly couplings: readonly IAutoMovieResolvedRig.ICoupling[];

  /** The ends in the order of the rig. */
  readonly ends: readonly IAutoMovieResolvedRig.IEnd[];

  /** The carriers in the order of the rig. */
  readonly carriers: readonly IAutoMovieResolvedRig.ICarrier[];

  /** The symmetries in the order of the rig. */
  readonly symmetries: readonly IAutoMovieResolvedRig.ISymmetry[];

  /**
   * Its whole mass, kilograms, or `null` when a link or a loose part does not
   * state its own.
   */
  readonly mass: number | null;

  /**
   * The rig with the links that were left out because they only follow, for whoever reads
   * where all links are. Absent, none was left out.
   */
  readonly whole?: IAutoMovieResolvedRig.IWhole;
}

export namespace IAutoMovieResolvedRig {
  /** Indices into `sites` for one rest correspondence. */
  export interface IRestPair {
    readonly from: number;
    readonly to: number;
  }

  /**
   * A rig with all of its links. Those that were left out stand behind all others in every
   * list, so each number of the rig without them means the same here.
   *
   * What was left out has no solid and no mass, and its coordinates follow by the couplings
   * that were left out with it, each behind those that it reads.
   */
  export interface IWhole
    extends Pick<
      IAutoMovieResolvedRig,
      "rig" | "links" | "coordinates" | "couplings"
    > {
    /** Digest of the rig as it was admitted, including drawing measurements, whatever was left out. */
    readonly digest: string;

    /** Number of the first link, coordinate and coupling that was left out. */
    readonly first: {
      readonly link: number;
      readonly coordinate: number;
      readonly coupling: number;
    };
  }

  /** A turn or length that several coordinates divide. */
  export interface IShare {
    /** Numbers of the coordinates. */
    readonly coordinates: Int32Array;

    /** The part of each, which sums to 1, or `null` when comfort decides it. */
    readonly shares: Float64Array | null;
  }

  /** A condition that always holds. A share in it is written as its parts. */
  export type ICoupling = ISum | ITable | IRod | ISwing | ILoop | ILatch;

  /**
   * When a tie between coordinates binds, and which way. Every member is absent in a tie
   * that always binds, both ways.
   */
  export interface ITie {
    /** What has to be met, all of it, while the tie is engaged. */
    readonly while?: readonly ICondition[];

    /** Whether the slack counts from the value that it has when the tie engages. */
    readonly engaged?: true;

    /** The one way in which the slack may change. */
    readonly oneWay?: IOneWay;
  }

  /** A coordinate that lies in a range, its bounds included, or outside of one. */
  export interface ICondition {
    /** Number of the coordinate. */
    readonly coordinate: number;

    /** Least value at which the condition is met. */
    readonly least: number;

    /** Greatest value at which the condition is met. */
    readonly most: number;

    /** States that it is met at all other values instead. Absent, it is met in the range. */
    readonly outside?: true;
  }

  /** One way of a slack, with the places at which it is caught. */
  export interface IOneWay {
    /** 1 where the slack may only become greater, -1 where it may only become smaller. */
    readonly sign: 1 | -1;

    /** Distance between two places at which it is caught. 0 catches it everywhere. */
    readonly pitch: number;
  }

  /** Values over a coordinate, linear between the rows. */
  export interface IRows {
    /** Value of the coordinate and what is read there in turn, the first rising. */
    readonly rows: Float64Array;

    /** Whether the rows are one round that goes on without end. */
    readonly repeats: boolean;
  }

  /** A weighted sum that stays in a range. */
  export interface ISum extends ITie {
    /** The variant. */
    readonly type: "sum";

    /** Numbers of the coordinates. */
    readonly coordinates: Int32Array;

    /** Their factors. */
    readonly factors: Float64Array;

    /**
     * What each term reads at its coordinate, `null` for the value itself. Absent, every
     * term reads the value.
     */
    readonly tables?: readonly (IRows | null)[];

    /**
     * Number of the coordinate whose value multiplies each term, -1 for none. Absent, no
     * term has one.
     */
    readonly times?: Int32Array;

    /** Least sum. */
    readonly least: number;

    /** Greatest sum. */
    readonly most: number;

    /** Number of the coordinate whose load the coupling bears. Absent, it bears none. */
    readonly holds?: number;
  }

  /** A coordinate that follows another one. */
  export interface ITable extends ITie {
    /** The variant. */
    readonly type: "table";

    /** Number of the free coordinate. */
    readonly leader: number;

    /** Number of the one that follows. */
    readonly follower: number;

    /** Value of the leader and of the follower in turn, the leader's rising. */
    readonly rows: Float64Array;

    /** Whether the rows are one round that goes on without end. Absent, they are not. */
    readonly repeats?: true;

    /** Whether it bears what pushes the follower. Absent, it does not. */
    readonly holds?: true;
  }

  /** A slide that a crank drives through a rod. */
  export interface IRod extends ITie {
    /** The variant. */
    readonly type: "rod";

    /** Number of the coordinate that turns the crank. */
    readonly leader: number;

    /** Number of the one that slides. */
    readonly follower: number;

    /** Length of the crank, metres. */
    readonly crank: number;

    /** Length of the rod, metres. */
    readonly rod: number;

    /** Distance of the line of the slide from the axis of the crank, metres. */
    readonly offset: number;

    /** Value of the leader at which the slide is farthest, degrees. */
    readonly dead: number;

    /** Whether it bears what pushes the follower. Absent, it does not. */
    readonly holds?: true;
  }

  /** A coordinate that follows how far a ball has swung away from a direction. */
  export interface ISwing extends ITie {
    /** The variant. */
    readonly type: "swing";

    /** Number of the coordinate `x` of the ball. `y` is the next one. */
    readonly ball: number;

    /** Unit direction in the frame of the joint from which the angle counts. */
    readonly from: IAutoMovieVector3;

    /** Number of the coordinate that follows. */
    readonly follower: number;

    /** Angle in degrees and value of the follower in turn, the angle rising. */
    readonly rows: Float64Array;
  }

  /** Two frames that stay joined. */
  export interface ILoop {
    /** The variant. */
    readonly type: "loop";

    /** One frame. */
    readonly a: IFixed;

    /** The other frame. */
    readonly b: IFixed;

    /** What holds between them, as it was declared. */
    readonly hold: IAutoMovieDirections;
  }

  /** A coordinate that another one frees. */
  export interface ILatch {
    /** The variant. */
    readonly type: "latch";

    /** Number of the locked coordinate. */
    readonly locked: number;

    /** Number of the coordinate that frees it. */
    readonly by: number;

    /** Least value of `by` at which `locked` may move. */
    readonly least: number;

    /** Greatest value of `by` at which `locked` may move. */
    readonly most: number;
  }

  /** A frame that is rigid in a link. */
  export interface IFixed {
    /** Number of the link. */
    readonly link: number;

    /** The frame in the link. */
    readonly transform: IAutoMovieRigidTransform;
  }

  /** A chain from a link to a site. */
  export interface IEnd {
    /** Number of the link at which it begins. */
    readonly from: number;

    /** Number of the site at which it ends. */
    readonly site: number;

    /**
     * Numbers of the links behind `from` up to the site's own. Empty for a site on a loose
     * part, which no link carries rigidly. Its `carried` names the link that moves the part.
     */
    readonly links: Int32Array;

    /** Numbers of the coordinates that move them. */
    readonly coordinates: Int32Array;

    /** Number of the link whose joint shows the free turn, or -1 without a rule. */
    readonly bend: number;
  }

  /** A link that stands on ends. */
  export interface ICarrier {
    /** Number of the link. */
    readonly link: number;

    /** Numbers of the ends. */
    readonly ends: Int32Array;
  }

  /**
   * A map of the rig onto itself, complete: a part without an image of its own
   * maps onto itself.
   */
  export interface ISymmetry {
    /** Number of the image of each link. */
    readonly links: Int32Array;

    /** Number of the image of each site. */
    readonly sites: Int32Array;

    /** Number of the image of each end. */
    readonly ends: Int32Array;

    /** Number of the image of each coordinate. */
    readonly coordinates: Int32Array;

    /** Factor on the value of each coordinate at its image. */
    readonly factors: Float64Array;

    /** Offset of the value at its image. */
    readonly offsets: Float64Array;
  }
}
