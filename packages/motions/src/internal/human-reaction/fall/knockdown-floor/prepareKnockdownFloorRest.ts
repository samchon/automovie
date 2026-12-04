import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { prepareHumanFloorRest } from "../../../../posture/internal/prepareHumanFloorRest";

/**
 * Bind one unchanged body's floor readers for repeated current postures.
 * Parameter body: The canonical body whose rig, rest and profile stay unchanged
 * for the owning plan or interval.
 * Returns: A reader of the actual posture and optional current-call FK/ROM
 * metadata; its root Y is ignored and the result is the original floor
 * height in metres.
 */
export function prepareKnockdownFloorRest(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => number {
  // The trunk's rest: the posture without its limb goals, as every
  // knockdown reading measures it.
  const rest: ReturnType<typeof prepareHumanFloorRest> =
    prepareHumanFloorRest(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): number => rest({ ...posture, limbs: {} }, projection).floor;
}
