import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalRecoveryState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalSupportSoleFoot } from "../../internal/physical-support/preparePhysicalSupportSoleFoot";
import { preparePhysicalSupportSoleFrame } from "../../internal/physical-support/preparePhysicalSupportSoleFrame";
import { preparePhysicalSupportSoleSide } from "../../internal/physical-support/preparePhysicalSupportSoleSide";
import type { AutoMovieCorePhysicalBalanceTypes } from "../dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCorePhysicalPlanarPolygon } from "../collision/AutoMovieCorePhysicalPlanarPolygon";

/**
 * A planted limb as the capture-point planner reads it.
 *
 * Its sole frame, outline in that frame and side, for any number of limbs.
 * A balance senses its own body, so every sense it reads shares the profile.
 */
export namespace AutoMovieCorePhysicalSupportSole {
  /** A planted limb: its endpoint bone, side, sole frame and outline. */
  export interface IFoot {
    /** Its endpoint bone. */
    bone: string;

    /** Its side among the planted limbs. */
    side: "left" | "right";

    /** Its sole frame, world x and z. */
    frame: AutoMovieCorePhysicalPlanarPolygon.IFrame;

    /** Its contact outline in that frame, x forward and y to the left. */
    polygon: AutoMovieCorePhysicalPlanarPolygon.IPoint[];
  }

  /**
   * Prepare a limb's sole frame at its endpoint, facing its heading.
   *
   * The origin is the endpoint or a given place. The heading is the one
   * latched at stance start, else the present one, relative to the authored
   * rotation, which faces +Z.
   *
   * @param profile The body's profile.
   * @param bone The limb's endpoint bone.
   * @param limb The limb's place in the support pattern.
   * @returns From the body's readings, the recovery's state and a place for the
   *   limb, world metres, if any, the sole frame, world x and z.
   */
  export function prepareFrame(
    profile: IAutoMoviePhysicalProfile,
    bone: string,
    limb: number,
  ): (
    sense: AutoMovieCorePhysicalBalanceTypes.ISense,
    state: Readonly<IAutoMoviePhysicalRecoveryState>,
    at?: IAutoMovieVector3,
  ) => AutoMovieCorePhysicalPlanarPolygon.IFrame {
    return preparePhysicalSupportSoleFrame(profile, bone, limb);
  }

  /**
   * Prepare a planted limb: bone, side, sole frame and outline in that frame.
   *
   * @param profile The body's profile.
   * @param bone The limb's endpoint bone.
   * @param limb The limb's place in the support pattern.
   * @returns From the body's readings, the recovery's state and the limb's
   *   side, the planted limb.
   */
  export function prepareFoot(
    profile: IAutoMoviePhysicalProfile,
    bone: string,
    limb: number,
  ): (
    sense: AutoMovieCorePhysicalBalanceTypes.ISense,
    state: Readonly<IAutoMoviePhysicalRecoveryState>,
    side: "left" | "right",
  ) => IFoot {
    return preparePhysicalSupportSoleFoot(profile, bone, limb);
  }

  /**
   * Prepare which side a limb is on.
   *
   * Left when its endpoint lies left of the other limbs' mean, along up × the
   * root's heading, which faces +Z as authored.
   *
   * @param limbs The body's limbs.
   * @param limb The limb's place in the support pattern.
   * @returns From the body's readings, its side.
   */
  export function prepareSide(
    limbs: readonly AutoMovieCorePhysicalBalanceTypes.ILimb[],
    limb: number,
  ): (sense: AutoMovieCorePhysicalBalanceTypes.ISense) => "left" | "right" {
    return preparePhysicalSupportSoleSide(limbs, limb);
  }
}
