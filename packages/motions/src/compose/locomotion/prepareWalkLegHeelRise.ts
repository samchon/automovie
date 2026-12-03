import {
  AutoMovieEngineAnkleDorsiflexion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootAnkle } from "../../posture/internal/prepareHumanFootAnkle";
import { WALK_LEG_ANKLE } from "./WALK_LEG_ANKLE";
import { WALK_LEG_RISE_REACHED } from "./WALK_LEG_RISE_REACHED";
import { prepareWalkLegLeanBounded } from "./prepareWalkLegLeanBounded";
import { prepareWalkLegRise } from "./prepareWalkLegRise";
import { prepareWalkRockerReachBoundary } from "./prepareWalkRockerReachBoundary";

/*
 * Prepare a foot's rocker search: the pitch a planted foot takes about its
 * toes' joint once its shank leans past the ankle's dorsal limit, for the
 * forefoot rocker begins where the ankle can bend no further (Perry and
 * Burnfield), so the ball never slides. The room is the ankle's distance from
 * its dorsal limit, less `ANKLE`, and the rise is `rise` on it.
 * Parameter body: The body's fixed segment lengths and foot socket.
 * Parameter side: The foot.
 * Returns: By one sole contact, its toe-joint pivot in world metres, its foot
 * heading in degrees, the room in degrees under which the heel begins to rise
 * (zero keeps the asked pitch until the limit itself) and the ankle's dorsal
 * limit in degrees (the unloaded foot's when absent, more as the foot takes
 * weight, `dorsal`), the heel-rise rule for a world-space hip, asked pitch and
 * optional current dorsal limit.
 */
export function prepareWalkLegHeelRise(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  pivot: IAutoMovieVector3,
  heading: number,
  width: number,
  dorsal?: number,
) => (hip: IAutoMovieVector3, pitch: number, dorsalAt?: number) => number {
  const ankleOf: ReturnType<typeof prepareHumanFootAnkle> =
    prepareHumanFootAnkle(body, side, "mtp");
  const leanOf: ReturnType<typeof prepareWalkLegLeanBounded> =
    prepareWalkLegLeanBounded(body);
  const span: number = body.measure.thigh + body.measure.shank;
  return (
    pivot,
    heading,
    width,
    dorsal = AutoMovieEngineAnkleDorsiflexion.unloaded,
  ) => {
    const at: (degrees: number) => IAutoMovieVector3 = ankleOf(pivot, heading);
    const lean: ReturnType<typeof leanOf> = leanOf(heading);
    const entry: ReturnType<typeof prepareWalkRockerReachBoundary> =
      prepareWalkRockerReachBoundary(at, span, WALK_LEG_RISE_REACHED);
    const rise: ReturnType<typeof prepareWalkLegRise> = prepareWalkLegRise(
      width,
      true,
    );
    return (
      hip: IAutoMovieVector3,
      pitch: number,
      dorsalAt: number = dorsal,
    ): number =>
      rise(
        (degrees: number): number => {
          // The ankle record is the reader's own, read here before its next pitch.
          const shank: number | undefined = lean(hip, at(degrees));
          return shank === undefined
            ? -Infinity
            : roomValue(shank, degrees, dorsalAt);
        },
        pitch,
        (degrees: number): boolean => AutoMovieEngineVector3.distance(at(degrees), hip) > span,
        (low: number, high: number): number | undefined =>
          entry(hip, low, high),
      );
  };
}

/*
 * The room a planted foot's ankle keeps before its dorsal limit (`dorsal`,
 * less `ANKLE`) at a shank's lean and a pitch, degrees: what `heelRise`
 * keeps.
 */
function roomValue(lean: number, pitch: number, dorsal: number): number {
  return -lean + dorsal - WALK_LEG_ANKLE - pitch;
}
