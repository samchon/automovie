import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanCollidersReading } from "../../collider-distance/prepareHumanCollidersReading";
import { listResolvedBones } from "../../prop-interception/listResolvedBones";

/*
 * The geometry of the clasp's clearance test (`HumanClasp.prepareChoose`): each
 * candidate hand's phalanx capsules and the partner candidate's forearm
 * collider, placed once per candidate, and the least signed gap between them,
 * queried per pair.
 */

/**
 * A candidate's forearm collider, placed for the pair search.
 *
 * @param body The forearm's owner.
 * @param side The forearm.
 * @returns From that person's displayed bones, world frame, the placed
 *   collider's distance reader.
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
