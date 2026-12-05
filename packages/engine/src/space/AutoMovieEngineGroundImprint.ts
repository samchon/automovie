import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieEngineRefusal } from "../motion/IAutoMovieEngineRefusal";
import { prepareGroundImprint } from "../internal/ground-imprint/prepareGroundImprint";

/** Prepare persistent footprints, wheel-track sections and other presses. */
export namespace AutoMovieEngineGroundImprint {
  /** A uniformly compliant material with a fixed sample spacing. */
  export interface IMaterial {
    /** Penetration per pascal in m/Pa, zero for rigid ground. */
    compliance: number;

    /** Maximum penetration below the original ground in metres. */
    depth: number;

    /** Fraction of displaced volume retained by compression, from 0 to 1. */
    compression: number;

    /** Maximum slope of the imprint displacement, in (0, 90] degrees. */
    repose: number;

    /** Spacing in metres of the XZ sample grid rooted at world zero. */
    spacing: number;
  }

  /** An imposed step of constant load on a fixed footprint. */
  export interface IContact extends IAutoMovieMotionInterval {
    /** The world XZ outline in metres, read at the start of a loaded soft contact. */
    outline: (t: number) => readonly IAutoMovieVector3[];

    /** A nonnegative vertical load in newtons, uniform over the outline. */
    load: number;
  }

  /** One ground support and its authored contact intervals. */
  export interface IProps {
    /** The undisturbed support, with pure height and optional sample readers. */
    ground: IAutoMovieMotionGround;

    /** Depth, compression and sample grid of the ground. */
    material: IMaterial;

    /** Contacts in nondecreasing start order on the film clock. */
    contacts: readonly IContact[];
  }

  /** A fully pressed imprint event. */
  export interface IPrint {
    /** Zero-based index of the authored contact. */
    contact: number;

    /** Maximum displacement below undisturbed ground in metres. */
    depth: number;

    /** Film second the print reaches its full depth. */
    time: number;
  }

  /** Immutable imprint history and active penetration readers. */
  export interface IPrepared {
    /** Bind the support at film second t, including impressions made at t. */
    at: (t: number) => IAutoMovieMotionGround;

    /** Impression events ordered by start, then by authored index. */
    prints: readonly IPrint[];

    /** Bind a contact index. The reader gives penetration in metres at t. */
    sunk: (contact: number) => (t: number) => number;
  }

  /** An inadmissible material or contact. */
  export type RefusalKind = "material" | "contact";

  /** Prepare persistent grid-column depressions for ordered, disjoint ground contacts. */
  export function prepare(
    props: IProps,
  ):
    | IAutoMovieMotionPreparationSuccess<IPrepared>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return prepareGroundImprint(props);
  }
}
