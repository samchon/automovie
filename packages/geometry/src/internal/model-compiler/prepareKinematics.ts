import type { IAutoMovieTransform } from "@automovie/interface";

import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import type { ILinkNode } from "./ILinkNode";
import { orderLinks } from "./orderLinks";

/** Place links once in parent order and retain the coordinates needed for subsequent poses. */
export function prepareKinematics(rootTree: {
  readonly rootLink: string;
  readonly links: ReadonlyMap<string, ILinkNode>;
}) {
  // Build global link rest frames and parent/child maps from root outward.
  const linkFramesMap: Map<string, IAutoMovieTransform> = new Map();
  const linkParentsMap: Map<string, string | null> = new Map();
  const linkChildrenMap: Map<string, string[]> = new Map();
  const jointHomesMap: Map<string, number> = new Map();
  const jointDrivesMap: Map<string, "independent" | "follower" | "passive"> = new Map();
  const explicitDrivesMap: Map<string, "independent" | "follower" | "passive"> = new Map();
  const jointPathsMap: Map<string, readonly (string | number)[]> = new Map();

  const orderedLinks: readonly string[] = orderLinks(rootTree);
  for (const linkId of orderedLinks) {
    const node: ILinkNode = rootTree.links.get(linkId)!;
    const parentFrame: IAutoMovieTransform =
      node.parent === null ? identity() : linkFramesMap.get(node.parent)!;
    const restFrame: IAutoMovieTransform =
      node.parent === null ? identity() : compose(parentFrame, node.restInParent);
    linkFramesMap.set(linkId, restFrame);
    linkParentsMap.set(linkId, node.parent);
    if (!linkChildrenMap.has(linkId)) linkChildrenMap.set(linkId, []);
    if (node.parent !== null) {
      const list: string[] | undefined = linkChildrenMap.get(node.parent);
      if (list) list.push(linkId);
      else linkChildrenMap.set(node.parent, [linkId]);
    }
    if (node.joint) {
      jointHomesMap.set(linkId, node.joint.home);
      jointDrivesMap.set(linkId, node.joint.drive);
      if (node.joint.explicitDrive !== undefined)
        explicitDrivesMap.set(linkId, node.joint.explicitDrive);
      jointPathsMap.set(linkId, node.joint.path);
    }
  }
  return {
    orderedLinks, linkFramesMap, linkParentsMap, linkChildrenMap, jointHomesMap,
    jointDrivesMap, explicitDrivesMap, jointPathsMap,
  };
}
