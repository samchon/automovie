import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedRig,
  IAutoMovieRigLink,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagedSamplePresent,
  IAutoMovieVector3,
} from "@automovie/interface";

import * as bodySpeedModule from "../internal/staged-motion/bodySpeed";
import * as isBodyStillOnModule from "../internal/staged-motion/isBodyStillOn";
import * as linkFrameModule from "../internal/staged-motion/linkFrame";
import * as nearestLoosePointModule from "../internal/staged-motion/nearestLoosePoint";
import { nearestSolid } from "../internal/staged-motion/nearestSolid";
import * as pointVelocityModule from "../internal/staged-motion/pointVelocity";
import * as sidePlaceModule from "../internal/staged-motion/sidePlace";
import * as sideVelocityModule from "../internal/staged-motion/sideVelocity";

/** Read world frame positions, matter velocities, RMS body speed and stillness from staged samples. */
export namespace AutoMovieKinematicsStagedSampling {
  /** Nearest solid of a body to a world point on a staged sample. */
  export interface INearestSolid {
    /** The solid declaration. */
    readonly solid: IAutoMovieRigSolid;

    /** Index of the link carrying the solid. */
    readonly link: number;

    /** Euclidean distance from the point to the solid, metres. */
    readonly distance: number;
  }

  /** Prepared per-rig nearest-solid query on a staged sample. */
  export type SolidReader = (
    sample: Pick<IAutoMovieStagedSamplePresent, "frames">,
    point: IAutoMovieVector3,
  ) => INearestSolid | null;

  /** Caller-supplied solid-search factory (e.g. memoized per rig across occurrences). */
  export type SolidSearch = (
    rig: Pick<IAutoMovieResolvedRig, "rig" | "links">,
  ) => SolidReader;

  /**
   * Prepare a nearest-solid query for a rig against world points on staged samples.
   */
  export function prepareNearestSolid(
    rig: Pick<IAutoMovieResolvedRig, "rig" | "links">,
  ): SolidReader {
    return nearestSolid(rig);
  }

  /** Nearest point of a loose part to a world point. */
  export interface INearestLoosePoint {
    /** Index of the point in the loose part. */
    readonly index: number;

    /** Euclidean distance from the asked point, metres. */
    readonly distance: number;
  }

  /**
   * Find the point of a loose part that lies nearest to a world point.
   *
   * @param points x, y and z of each point of the sampled part, metres.
   * @returns `null` for a part without points.
   */
  export function nearestLoosePoint(
    points: Float32Array | undefined,
    point: IAutoMovieVector3,
  ): INearestLoosePoint | null {
    return nearestLoosePointModule.nearestLoosePoint(points, point);
  }

  /**
   * World frame of a link on a staged sample, metres and a unit quaternion.
   */
  export function linkFrame(
    sample: Pick<IAutoMovieStagedSamplePresent, "frames">,
    link: number,
  ): IAutoMovieRigidTransform {
    return linkFrameModule.linkFrame(sample, link);
  }

  /**
   * World position of one resolved relation frame on a staged sample, metres.
   *
   * @returns `null` when a body is absent, and for a side whose place follows from more than
   *   the sampled links and points, such as a projection.
   */
  export function sidePlace(
    motion: Pick<IAutoMovieStagedMotion, "bodies">,
    sample: Pick<IAutoMovieStagedSample, "bodies">,
    side: IAutoMovieResolvedFrame,
  ): IAutoMovieVector3 | null {
    return sidePlaceModule.sidePlace(motion, sample, side);
  }

  /**
   * World velocity of the matter represented by a resolved frame at `point`, metres per second.
   *
   * @param search How the nearest solid is found, where a caller asks for many points.
   *   Absent, each call prepares the solids that it asks.
   * @returns `null` when a body is absent or has no rates, and for a side that is no matter,
   *   such as a common centre of mass.
   */
  export function sideVelocity(
    motion: Pick<IAutoMovieStagedMotion, "bodies">,
    sample: Pick<IAutoMovieStagedSample, "bodies">,
    side: IAutoMovieResolvedFrame,
    point: IAutoMovieVector3,
    search?: SolidSearch,
  ): IAutoMovieVector3 | null {
    return sideVelocityModule.sideVelocity(motion, sample, side, point, search);
  }

  /**
   * World velocity of a point rigidly attached to a link on a staged sample, metres per second.
   *
   * @returns `null` when the sample was read without rates.
   */
  export function pointVelocity(
    sample: Pick<IAutoMovieStagedSamplePresent, "frames" | "velocities">,
    link: number,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 | null {
    return pointVelocityModule.pointVelocity(sample, link, point);
  }

  /**
   * Kinetic-energy RMS speed of a whole staged body, metres per second.
   *
   * @param linksById Declared links by id, where a caller asks for many samples of one rig.
   *   Absent, each call indexes them.
   * @returns `null` when the sample has no rates or a link states no mass.
   */
  export function bodySpeed(
    rig: Pick<IAutoMovieResolvedRig, "rig" | "links">,
    sample: Pick<IAutoMovieStagedSamplePresent, "frames" | "velocities">,
    linksById?: ReadonlyMap<string, IAutoMovieRigLink>,
  ): number | null {
    return bodySpeedModule.bodySpeed(rig, sample, linksById);
  }

  /**
   * Return whether a staged body is provably stationary throughout `[start, end]`.
   */
  export function isBodyStillOn(
    motion: Pick<IAutoMovieStagedMotion, "curves">,
    body: Pick<
      IAutoMovieStagedBody,
      "placements" | "loose" | "parted" | "opened" | "coordinates"
    >,
    start: number,
    end: number,
  ): boolean {
    return isBodyStillOnModule.isBodyStillOn(motion, body, start, end);
  }
}
