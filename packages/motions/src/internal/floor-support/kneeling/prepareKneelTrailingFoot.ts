import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootPivotPlacement } from "../../foot-support/prepareHumanFootPivotPlacement";
import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import type { IKneelFootKey } from "./IKneelFootKey";
import { HALVINGS } from "./prepare-kneel-trailing-foot/HALVINGS";
import { required } from "./required";

/**
 * A planted foot left behind its hip as the other knee comes down ahead of it,
 * as a lunge's trailing foot: kept flat while its ankle stays within its
 * dorsiflexion range, otherwise up on its toes by the least heel rise that
 * brings the ankle back to that range, the toes' joint kept on its floor point
 * and the toes extending by the rise up to their range. The ankle's flexion is
 * read on the knee the two-bone leg puts between the hip and the ankle, bent
 * toward the body's forward, the leg's pole.
 * Parameter body: The body.
 * Parameter side: The leg.
 * Parameter hip: The leg's hip joint in the key, world metres.
 * Parameter foot: The planted foot.
 * Parameter forward: The body's forward, the direction the knee bends toward.
 * Returns: The foot, flat or on its toes, or null without a reachable bracket.
 */
export function prepareKneelTrailingFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  hip: IAutoMovieVector3,
  foot: IKneelFootKey,
  forward: IAutoMovieVector3,
) => IKneelFootKey | null {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const range: number = required(`${side}Foot`, "flexion");
  const extension: number = required(`${side}Toes`, "flexion");
  const toe: number = AutoMovieCoreVector3.length(
    AutoMovieCoreVector3.subtract(
      prepareHumanFootOffset(body, side, "toe")(),
      prepareHumanFootOffset(body, side, "mtp")(),
    ),
  );
  const pivotAt: ReturnType<typeof prepareHumanFootPivotPlacement> =
    prepareHumanFootPivotPlacement(body, side, {
      type: "socket",
      socket: "mtp",
    });
  return (
    hip: IAutoMovieVector3,
    foot: IKneelFootKey,
    forward: IAutoMovieVector3,
  ): IKneelFootKey | null => {
    const floor: number =
      foot.at.y -
        toe * Math.sin((Math.max(0, -foot.pitch - extension) * Math.PI) / 180);
    function raised(rise: number): IKneelFootKey {
      return {
        ...foot,
        at: {
          ...foot.at,
          y:
            floor +
            toe * Math.sin((Math.max(0, rise - extension) * Math.PI) / 180),
        },
        pitch: -rise,
        toes: Math.min(extension, rise),
      };
    }
    // The ankle's dorsiflexion at a heel rise: the shank, from the ankle to
    // the knee, leaning forward over the foot's up axis.
    function flexion(rise: number): number | null {
      const placed: IKneelFootKey = raised(rise);
      const pose: IAutoMovieMotionHumanFoot.IPlacement = pivotAt(
        placed.at,
        placed.heading,
        placed.pitch,
      );
      const reach: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        pose.ankle,
        hip,
      );
      const d: number = AutoMovieCoreVector3.length(reach);
      if (d === 0 || d > m.thigh + m.shank || d < Math.abs(m.thigh - m.shank))
        return null;
      const u: IAutoMovieVector3 = AutoMovieCoreVector3.scale(reach, 1 / d);
      const pole: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        forward,
        AutoMovieCoreVector3.scale(u, AutoMovieCoreVector3.dot(forward, u)),
      );
      const a: number = (m.thigh * m.thigh - m.shank * m.shank +
        d * d) /
        (2 *
        d);
      if (AutoMovieCoreVector3.length(pole) === 0 && Math.abs(a) < m.thigh)
        return null;
      const knee: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        hip,
        AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.scale(u, a),
          AutoMovieCoreVector3.scale(
            AutoMovieCoreVector3.normalize(pole),
            Math.sqrt(Math.max(0, m.thigh * m.thigh - a * a)),
          ),
        ),
      );
      const shank: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        knee,
        pose.ankle,
      );
      const up: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        pose.rotation,
        {
          x: 0,
          y: 1,
          z: 0,
        },
      );
      const ahead: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        pose.rotation,
        {
          x: 0,
          y: 0,
          z: 1,
        },
      );
      return (
        (Math.atan2(
          AutoMovieCoreVector3.dot(shank, ahead),
          AutoMovieCoreVector3.dot(shank, up),
        ) *
          180) /
        Math.PI
      );
    }
    function feasible(rise: number): boolean {
      const angle: number | null = flexion(rise);
      return angle !== null && angle <= range;
    }
    if (feasible(-foot.pitch)) return foot;
    if (-foot.pitch >= 90 || !feasible(90)) return null;
    const rise: number = AutoMovieCoreMath.bracketedBisection(
      (degrees: number): boolean => !feasible(degrees),
      -foot.pitch,
      90,
      90 * 2 ** -HALVINGS,
      "upper",
    );
    return feasible(rise) ? raised(rise) : null;
  };
}
