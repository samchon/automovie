import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, AutoMovieHumanSide, IAutoMovieResolvedBones } from "@automovie/interface";
import { listResolvedBones } from "../../prop-interception/listResolvedBones";
import { prepareHumanCollidersReading } from "../../collider-distance/prepareHumanCollidersReading";

/*
 * The geometry of the clasp's clearance test (`HumanClasp.prepareChoose`): each
 * candidate hand's phalanx capsules and the partner candidate's forearm
 * collider, placed once per candidate, and the least signed gap between them,
 * queried per pair.
 */

/**
 * A candidate's forearm collider, placed for the pair search.
 * Parameter body: The forearm's owner.
 * Parameter side: The forearm.
 * Returns: From that person's displayed bones, world frame, the placed
 * collider's distance reader.
 */
export function prepareForearm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  bones: IAutoMovieResolvedBones,
) => ReturnType<ReturnType<typeof prepareHumanCollidersReading>> {
  const index: number = AutoMovieEngineBoneIndex[`${side}LowerArm`];
  const reading: ReturnType<typeof prepareHumanCollidersReading> =
    prepareHumanCollidersReading(body);
  return (
    bones: IAutoMovieResolvedBones,
  ): ReturnType<ReturnType<typeof prepareHumanCollidersReading>> =>
    reading(listResolvedBones([bones[index]!]));
}
