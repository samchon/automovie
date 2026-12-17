import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareHumanFootOffset,
} from "../../jump/prepareHumanFootOffset";
import { humanFrameForward } from "../crawl/humanFrameForward";
import type { IKneelFootKey } from "./IKneelFootKey";
import { required } from "./required";

/**
 * A foot tucked behind a knee that rests on the floor: on its toes straight
 * behind the knee, the ankle at its dorsiflexion range.
 * Parameter body: The body.
 * Parameter side: The leg.
 * Parameter kneeAt: The knee joint, world metres.
 * Parameter yaw: The heading the knee points along, degrees about +Y.
 * Parameter floor: The height of the toes' joint when the foot stands flat, world
 * metres.
 * Returns: The foot, or null when neither toe branch reaches the knee.
 */
export function prepareKneelTuckedFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  kneeAt: IAutoMovieVector3,
  yaw: number,
  floor: number,
) => IKneelFootKey | null {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const dorsiflexion: number = required(`${side}Foot`, "flexion");
  const extension: number = required(`${side}Toes`, "flexion");
  const mtp: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "mtp")();
  const toe: number = AutoMovieCoreVector3.distance(
    prepareHumanFootOffset(body, side, "toe")(),
    mtp,
  );
  // The ball is behind the knee in the sagittal plane. Its lateral offset
  // consumes part of the shank before the ankle flexion is applied.
  const length: number = Math.sqrt(m.shank * m.shank - mtp.x * mtp.x);
  const degrees: number = 180 / Math.PI;
  const flex: number = dorsiflexion / degrees;
  const limit: number = extension / degrees;
  const a: number = length * Math.cos(flex) - mtp.y;
  const b: number = mtp.z - length * Math.sin(flex);
  return (
    kneeAt: IAutoMovieVector3,
    yaw: number,
    floor: number,
  ): IKneelFootKey | null => {
    // At rise p the ankle is L cos(p+flex) below the knee. Beyond the toe
    // limit the ball rises by toe sin(p-limit). Each branch is one sinusoid.
    const height: number = kneeAt.y - floor;
    function solve(
      cosine: number,
      sine: number,
      low: number,
      high: number,
    ): IKneelFootKey | null {
      const amplitude: number = Math.hypot(cosine, sine);
      if (!(amplitude > 0 && Math.abs(height) <= amplitude)) return null;
      const phase: number = Math.atan2(sine, cosine);
      const offset: number = Math.acos(height / amplitude);
      for (const angle of [phase + offset, phase - offset]) {
        const p: number = angle < 0 ? angle + 2 * Math.PI : angle;
        if (p < low || p > high) continue;
        const back: number =
          length * Math.sin(p + flex) -
            mtp.y * Math.sin(p) -
            mtp.z * Math.cos(p);
        if (!(back >= 0)) continue;
        const at: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
          kneeAt,
          AutoMovieCoreVector3.scale(humanFrameForward(yaw), back),
        );
        return {
          at: { ...at, y: floor + toe * Math.sin(Math.max(0, p - limit)) },
          heading: yaw,
          pitch: -p * degrees,
          toes: Math.min(extension, p * degrees),
          planted: true,
        };
      }
      return null;
    }
    return solve(a, b, 0, Math.min(limit, Math.PI - flex)) ??
      solve(
        a - toe * Math.sin(limit),
        b + toe * Math.cos(limit),
        limit,
        Math.PI - flex,
      );
  };
}
