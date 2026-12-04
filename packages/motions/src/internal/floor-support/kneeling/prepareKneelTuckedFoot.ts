import type { IKneelFootKey } from "./IKneelFootKey";
import { required } from "./required";
import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import {
  prepareHumanFootOffset,
} from "../../../posture/internal/prepareHumanFootOffset";
import {
  prepareHumanFootPivotPlacement,
} from "../../../posture/internal/prepareHumanFootPivotPlacement";
import { humanFrameForward } from "../../../posture/internal/humanFrameForward";
import { prepareHumanFootAt } from "../../../posture/internal/prepareHumanFootAt";

/*
 * A foot tucked behind a knee that rests on the floor: on its toes straight
 * behind the knee, the ankle at its dorsiflexion range.
 * Parameter body: The body.
 * Parameter side: The leg.
 * Parameter kneeAt: The knee joint, world metres.
 * Parameter yaw: The heading the knee points along, degrees about +Y.
 * Parameter floor: The height of the toes' joint when the foot stands flat, world
 * metres.
 * Returns: The foot.
 */
export function prepareKneelTuckedFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  kneeAt: IAutoMovieVector3,
  yaw: number,
  floor: number,
) => IKneelFootKey {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const dorsiflexion: number = required(`${side}Foot`, "flexion");
  const extension: number = required(`${side}Toes`, "flexion");
  const toe: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(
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
    kneeAt: IAutoMovieVector3,
    yaw: number,
    floor: number,
  ): IKneelFootKey => {
    const forward: IAutoMovieVector3 = humanFrameForward(yaw);
    function atPitch(pitch: number): (d: number) => IAutoMovieVector3 {
      const height: number =
        floor +
        toe * Math.sin((Math.max(0, pitch - extension) * Math.PI) / 180);
      return (d: number): IAutoMovieVector3 => ({
        ...AutoMovieEngineVector3.subtract(
          kneeAt,
          AutoMovieEngineVector3.scale(forward, d),
        ),
        y: height,
      });
    }
    function foot(d: number, pitch: number): IKneelFootKey {
      return {
        at: atPitch(pitch)(d),
        heading: yaw,
        pitch: -pitch,
        toes: Math.min(extension, pitch),
        planted: true,
      };
    }
    function ankle(at: IKneelFootKey): IAutoMovieVector3 {
      return pivotAt(at.at, at.heading, at.pitch).ankle;
    }
    function back(pitch: number): number {
      const at: (d: number) => IAutoMovieVector3 = atPitch(pitch);
      const pivot: ReturnType<ReturnType<typeof prepareHumanFootAt>> =
        prepareHumanFootAt(body, side, "mtp")(yaw, -pitch);
      // Forty halvings narrow a bracket under a metre to below a picometre,
      // past a double's resolution of a coordinate of a metre.
      let lo: number = 0;
      let hi: number = m.shank + m.footLength;
      for (let i: number = 0; i < 40; i++) {
        const mid: number = (lo + hi) / 2;
        if (
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(pivot(at(mid)).ankle, kneeAt),
          ) < m.shank
        )
          lo = mid;
        else hi = mid;
      }
      return (lo + hi) / 2;
    }
    // Six substitutions of the pitch for the slope it gives the shank. The
    // map contracts: a degree of pitch moves the ankle by the toe-joint-to-
    // ankle lever times a radian's share, about 0.12 m / 0.43 m of the
    // shank's slope, so each round shrinks the error to about 0.3 of the
    // last and six rounds take a 30 degree start below 0.03 degrees.
    let pitch: number = 90 - dorsiflexion;
    for (let i: number = 0; i < 6; i++) {
      const rise: number = ankle(foot(back(pitch), pitch)).y - kneeAt.y;
      pitch =
        90 -
        dorsiflexion +
        (Math.asin(Math.max(-1, Math.min(1, rise / m.shank))) * 180) /
          Math.PI;
    }
    return foot(back(pitch), pitch);
  };
}
