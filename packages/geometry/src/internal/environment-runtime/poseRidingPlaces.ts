import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform";
import type { IRidingPlaceNode } from "./IRidingPlaceNode";
import type { IRidingPlaceTree } from "./IRidingPlaceTree";
import { environmentFrame } from "./environmentFrame";

/**
 * Compose the world frame of every acyclic place in `tree` at one instant (#8811).
 *
 * Each riding link's frame is multiplied exactly once in topological parent-before-child
 * order so rest layouts never rebuild per sample and interior distances stay exact.
 */
export function poseRidingPlaces(
  tree: IRidingPlaceTree,
  partFrameAtInstant: (node: IRidingPlaceNode) => IAutoMovieRigidTransform,
  onFrameComposed?: (placeId: string) => void,
): ReadonlyMap<string, IAutoMovieRigidTransform> {
  const worldFrames = new Map<string, IAutoMovieRigidTransform>();
  const identityFrame: IAutoMovieRigidTransform = environmentFrame();

  for (const node of tree.order) {
    const parentWorld: IAutoMovieRigidTransform =
      node.parent !== null
        ? (worldFrames.get(node.parent) ?? identityFrame)
        : identityFrame;
    const carrierFrame: IAutoMovieRigidTransform = partFrameAtInstant(node);
    const parentWithCarrier: IAutoMovieRigidTransform =
      prepareCompose(parentWorld)(carrierFrame);
    const world: IAutoMovieRigidTransform =
      prepareCompose(parentWithCarrier)(node.restOffset);
    worldFrames.set(node.id, world);
    onFrameComposed?.(node.id);
  }

  return worldFrames;
}
