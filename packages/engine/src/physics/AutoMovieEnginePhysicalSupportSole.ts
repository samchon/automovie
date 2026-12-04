import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalRecoveryState,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "./AutoMovieEnginePhysicalIcpPlannerTools";
import {
  AutoMovieEnginePhysicalPlanarPolygon,
} from "./AutoMovieEnginePhysicalPlanarPolygon";
import { physicalSegmentIndex } from "../internal/physical-geometry/physicalSegmentIndex";

/**
 * A planted limb as the capture-point planner reads it, for a body of any
 * number of limbs: its sole frame, its contact outline in that frame and its
 * side among the others. A body's balance senses that body alone, so the profile
 * and the limbs a sole is prepared with are those of every sense it reads.
 */
export namespace AutoMovieEnginePhysicalSupportSole {
  /** A planted limb: its endpoint bone, side, sole frame and outline. */
  export interface IFoot {
    /** Its endpoint bone. */
    bone: string;

    /** Its side among the planted limbs. */
    side: "left" | "right";

    /** Its sole frame, world x and z. */
    frame: AutoMovieEnginePhysicalPlanarPolygon.IFrame;

    /** Its contact outline in that frame, x forward and y to the left. */
    polygon: AutoMovieEnginePhysicalPlanarPolygon.IPoint[];
  }

  /**
   * Prepare a limb's sole frame: origin at its support endpoint (or a given
   * place) and forward along its heading, the limb's as latched when its stance
   * began, else its present one, each relative to its authored rotation, which
   * faces +z.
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
    sense: AutoMovieEnginePhysicalBalanceTypes.ISense,
    state: Readonly<IAutoMoviePhysicalRecoveryState>,
    at?: IAutoMovieVector3,
  ) => AutoMovieEnginePhysicalPlanarPolygon.IFrame {
    const index: number = physicalSegmentIndex(profile, bone);
    return (
      sense: AutoMovieEnginePhysicalBalanceTypes.ISense,
      state: Readonly<IAutoMoviePhysicalRecoveryState>,
      at?: IAutoMovieVector3,
    ): AutoMovieEnginePhysicalPlanarPolygon.IFrame => {
      const rotation: IAutoMovieQuaternion =
      state.seating?.[bone]?.anchor?.rotation ??
      sense.segments[index]!.rotation();
      const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(
          rotation,
          AutoMovieEngineQuaternion.inverse(sense.targets[bone]!.rotation),
        ),
        { x: 0, y: 0, z: 1 },
      );
      const length: number = Math.hypot(turned.x, turned.z);
      const origin: IAutoMovieVector3 = at ?? sense.actual(limb);
      return {
      origin: { x: origin.x, z: origin.z },
      forward:
        length > 0
          ? { x: turned.x / length, z: turned.z / length }
          : { x: 0, z: 1 },
    };
    };
  }

  /**
   * Prepare a planted limb: its endpoint bone, its side, its sole frame
   * (`prepareFrame`) and its contact outline in that frame.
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
    sense: AutoMovieEnginePhysicalBalanceTypes.ISense,
    state: Readonly<IAutoMoviePhysicalRecoveryState>,
    side: "left" | "right",
  ) => IFoot {
    const frame: (
      sense: AutoMovieEnginePhysicalBalanceTypes.ISense,
      state: Readonly<IAutoMoviePhysicalRecoveryState>,
      at?: IAutoMovieVector3,
    ) => AutoMovieEnginePhysicalPlanarPolygon.IFrame = prepareFrame(
      profile,
      bone,
      limb,
    );
    return (
      sense: AutoMovieEnginePhysicalBalanceTypes.ISense,
      state: Readonly<IAutoMoviePhysicalRecoveryState>,
      side: "left" | "right",
    ): IFoot => {
      const sole: AutoMovieEnginePhysicalPlanarPolygon.IFrame = frame(
        sense,
        state,
      );
      const local: (
        p: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
      ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint =
        AutoMovieEnginePhysicalPlanarPolygon.prepareLocal(sole);
      return {
        bone,
        side,
        frame: sole,
        polygon: AutoMovieEnginePhysicalPlanarPolygon.hull(
          sense
            .footprint(limb, state)
            .points.map(
              (
                p: IAutoMovieVector3,
              ): AutoMovieEnginePhysicalPlanarPolygon.IPoint => local(p),
            ),
        ),
      };
    };
  }

  /**
   * Prepare which side a limb is on: left when its endpoint lies left of the
   * other limbs' mean, left being up x the root's heading, which faces +z as
   * authored.
   *
   * @param limbs The body's limbs.
   * @param limb The limb's place in the support pattern.
   * @returns From the body's readings, its side.
   */
  export function prepareSide(
    limbs: readonly AutoMovieEnginePhysicalBalanceTypes.ILimb[],
    limb: number,
  ): (sense: AutoMovieEnginePhysicalBalanceTypes.ISense) => "left" | "right" {
    const bone: string = limbs[limb]!.bone;
    const others: readonly number[] = limbs.flatMap(
      (other, index): number[] => (other.bone === bone ? [] : [index]),
    );
    const share: number = 1 / Math.max(1, others.length);
    return (
      sense: AutoMovieEnginePhysicalBalanceTypes.ISense,
    ): "left" | "right" => {
      const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(
          sense.root.body.rotation(),
          AutoMovieEngineQuaternion.inverse(
            sense.targets[sense.root.segment.bone]!.rotation,
          ),
        ),
        { x: 0, y: 0, z: 1 },
      );
      const at: IAutoMovieVector3 = sense.actual(limb);

      const mean: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        others.reduce(
          (sum: IAutoMovieVector3, index: number): IAutoMovieVector3 =>
            AutoMovieEngineVector3.add(sum, sense.actual(index)),
          { x: 0, y: 0, z: 0 },
        ),
        share,
      );
      return (at.x - mean.x) * forward.z - (at.z - mean.z) * forward.x >= 0
        ? "left"
        : "right";
    };
  }
}
