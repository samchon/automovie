import type { IHumanChannelMotion } from "../skin-rig/IHumanChannelMotion";
import type { IHumanHelper } from "../skin-rig/IHumanHelper";
import type { IHumanGlobeRadius } from "./IHumanGlobeRadius";
import type { IHumanLidSurface } from "./IHumanLidSurface";

/** The bound eyes' lid helpers, their channel rows and their skin shares. */
export interface IHumanLidRig {
  /** Each bound pair of helpers, upper lid before lower lid. */
  helpers: IHumanHelper[];

  /** The lid channels' rows on the helpers. */
  expressionJoints: IHumanChannelMotion[];

  /** The bound eyes' lids in input order. */
  sides: IHumanLidRig.ISide[];

  /**
   * Each vertex's share of the head weight its eye's upper lid takes, the
   * margin over the pupil at one.
   */
  upper: Float64Array;

  /** Each vertex's share of the head weight its eye's lower lid takes. */
  lower: Float64Array;

  /** Part of a carried face shift that the lid binding takes over, 0 to 1. */
  influence: Map<number, number>;
}
export namespace IHumanLidRig {
  /** One eye's lids. */
  export interface ISide {
    /** The eye the lids turn about. */
    eye: "leftEye" | "rightEye";

    /** The upper lid's helper. */
    upper: string;

    /** The lower lid's helper. */
    lower: string;

    /** The globe centre, the eye's rest origin, metres. */
    centre: readonly [number, number, number];

    /** The globe's radius along a rest-frame direction from its centre. */
    radius: IHumanGlobeRadius;

    /** Equatorial radius, metres. */
    equator: number;

    /** Greatest rest clearance off the globe of a margin sample, metres. */
    marginGap: number;

    /** Upper then lower posterior edge, each from minimum to maximum Z. */
    margins: readonly [readonly number[], readonly number[]] | undefined;

    /** Project the lining and the face at one pose-space key. */
    surface?: IHumanLidSurface;

    /** The angle between the margins over the pupil, degrees. */
    contact: number;

    /** The vertices within reach of the lids, ascending. */
    vertices: number[];

    /**
     * Vertices in `vertices` plus their 1-ring triangle neighbours: every vertex
     * whose carried direct shift or normal can affect this eye's driven lid keys.
     */
    support?: ReadonlySet<number>;

    /** Each of `vertices`' rest clearance off the globe, metres. */
    gaps: Float64Array;
  }
}
