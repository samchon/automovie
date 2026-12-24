import type {
  IAutoMovieBone,
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IInspectedBoneBasisResult } from "./IInspectedBoneBasisResult";
import { assertPositiveScale } from "./assertPositiveScale";
import { composeLocalTransform } from "./composeLocalTransform";

/**
 * The parent and rest a mapped node implies: walk to the nearest mapped
 * ancestor, then fold every unmapped helper's TRS into the node's own, nearest
 * helper first. A node without a mapped ancestor keeps its local TRS. The node
 * and each folded helper need a positive scale.
 */
export function inspectedBoneBasis(
  node: IAutoMovieExternalMotionNodeInspection,
  nodes: Map<string, IAutoMovieExternalMotionNodeInspection>,
  nodeToBone: ReadonlyMap<string, IAutoMovieBone["bone"]>,
): IInspectedBoneBasisResult {
  assertPositiveScale(node);
  const helpers: IAutoMovieExternalMotionNodeInspection[] = [];

  // An inspector's hierarchy is an acyclic forest, so the walk meets each
  // ancestor once and ends after at most every node; an inspection whose
  // parents loop through unmapped helpers is refused instead of circled.
  const walked: Set<string> = new Set<string>([node.id]);
  let parentId: string | null = node.parent;
  while (parentId !== null) {
    if (walked.has(parentId))
      throw new Error(
        `External motion node "${node.id}" has a parent cycle through "${parentId}".`,
      );
    walked.add(parentId);
    const mappedParent: IAutoMovieBone["bone"] | undefined =
      nodeToBone.get(parentId);
    if (mappedParent !== undefined) {
      let rest: IAutoMovieTransform = node.transform;
      for (const helper of helpers) {
        assertPositiveScale(helper);
        rest = composeLocalTransform(helper.transform, rest);
      }
      return {
        parent: mappedParent,
        rest,
        helpers: helpers.map(
          ({
            transform,
          }: IAutoMovieExternalMotionNodeInspection): IAutoMovieTransform =>
            transform,
        ),
      };
    }
    const parent: IAutoMovieExternalMotionNodeInspection = nodes.get(parentId)!;
    helpers.push(parent);
    parentId = parent.parent;
  }
  return { parent: null, rest: node.transform, helpers: [] };
}
