import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTargetGridGrid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFrameLocal } from "../../internal/reference-frames/prepareHumanFrameLocal";
import { prepareHumanTargetFallback } from "../../internal/reference-frames/prepareHumanTargetFallback";
import { prepareHumanTargetGridNearest } from "../../internal/target-grid/prepareHumanTargetGridNearest";
import { preparePlaceHumanTargetGrid } from "../../internal/target-grid/preparePlaceHumanTargetGrid";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";

/*
 * Checks that a captured point is at the place a law names.
 *
 * A law states a hand's place by three names. This verdict reads the place back
 * from the displayed pose: it asks which names the point is nearest to on the
 * body as it stands, and passes when they are the names the law wrote. A table
 * share that drifts from what its name means on some body of the sweep fails
 * here, on that body.
 */
export namespace MotionPlaceVerdicts {
  /*
   * The verdict that a point is at a named place.
   * Parameter name: The verdict's name.
   * Parameter body: The body.
   * Parameter posture: The root and the heading of the displayed pose.
   * Parameter side: The acting hand.
   * Parameter point: The captured point, world metres.
   * Parameter expected: The names the law wrote.
   * Returns: The verdict; its detail gives the names found and the point's
   * offset from the named place (out, up, forward) in arm lengths.
   */
  export function at(
    name: string,
    body: IAutoMovieMotionHumanBody,
    posture: Pick<IAutoMovieMotionHumanPosture, AtPosture>,
    side: AutoMovieHumanSide,
    point: IAutoMovieVector3,
    expected: IAutoMovieMotionHumanTargetGridGrid,
  ): IMotionCaptureCase.IVerdict {
    const found = prepareHumanTargetGridNearest(body, side)(posture, point);
    const frame: IAutoMovieMotionHumanFrame = {
      origin: { x: posture.root.x, y: 0, z: posture.root.z },
      yaw: posture.yaw,
    };
    const toLocal: ReturnType<typeof prepareHumanFrameLocal> =
      prepareHumanFrameLocal(frame);
    const local: IAutoMovieVector3 = toLocal(point);
    const named: IAutoMovieVector3 = toLocal(
      prepareHumanTargetFallback(
        body,
        preparePlaceHumanTargetGrid(body, side)(expected),
      )(posture).point,
    );
    const arm: number = body.measure.upperArm + body.measure.forearm;
    function share(value: number): string {
      return (value / arm).toFixed(2);
    }
    return {
      name,
      passed:
        found.height === expected.height &&
        found.lateral === expected.lateral &&
        found.distance === expected.distance,
      detail:
        `${found.height}, ${found.lateral}, ${found.distance}; off by out ` +
        `${share((side === "left" ? 1 : -1) * (local.x - named.x))}, up ` +
        `${share(local.y - named.y)}, forward ${share(local.z - named.z)} arm`,
    };
  }
}

/*
 * The alternatives of `AtPosture`'s site.
 */
type AtPosture = "root" | "yaw";
