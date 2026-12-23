import type { IAutoMovieExternalMotionNodeInspection } from "@automovie/interface";

import type { IAutoMovieJointMapping } from "../../motion/IAutoMovieJointMapping";
import type { IAutoMovieJointRig } from "../../motion/IAutoMovieJointRig";
import { claimJoints } from "./claimJoints";

/** Pairs each joint with the one node that claims it by name. */
export function proposeJoints<Joint extends string>(
  nodes: readonly Pick<
    IAutoMovieExternalMotionNodeInspection,
    "id" | "name" | "parent"
  >[],
  rig: IAutoMovieJointRig<Joint>,
): IAutoMovieJointMapping.IPair<Joint>[] {
  const places: Map<string | null, number> = new Map(
    nodes.map(
      (
        { id }: Pick<IAutoMovieExternalMotionNodeInspection, "id">,
        place: number,
      ): [string, number] => [id, place],
    ),
  );
  const claims: Map<Joint, number[]> = claimJoints(
    nodes.map(
      ({
        name,
      }: Pick<IAutoMovieExternalMotionNodeInspection, "name">): string | null =>
        name,
    ),
    nodes.map(
      ({
        parent,
      }: Pick<IAutoMovieExternalMotionNodeInspection, "parent">):
        | number
        | undefined => places.get(parent),
    ),
    rig,
  );
  return [...claims].flatMap(
    ([joint, claimants]: [
      Joint,
      number[],
    ]): IAutoMovieJointMapping.IPair<Joint>[] =>
      claimants.length === 1 ? [{ node: nodes[claimants[0]!]!.id, joint }] : [],
  );
}
