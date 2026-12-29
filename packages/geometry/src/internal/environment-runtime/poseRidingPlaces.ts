import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { multiply, rotateVector } from "../rotation/quaternion";
import type { IRidingPlaceNode } from "./IRidingPlaceNode";
import type { IRidingPlaceTree } from "./IRidingPlaceTree";
import { environmentFrame } from "./environmentFrame";

/**
 * Compose the world frame of every acyclic place in `tree` at one instant (#8811).
 *
 * Each riding link's frame is multiplied directly once in topological parent-before-child
 * order (without per-node closure allocation) so rest layouts never rebuild per sample
 * and interior distances stay exact.
 */
export function poseRidingPlaces(
  tree: IRidingPlaceTree,
  partFrameAtInstant: (
    node: IRidingPlaceNode,
    parentWorld: IAutoMovieRigidTransform,
  ) =>
    | IAutoMovieRigidTransform
    | { readonly frame: IAutoMovieRigidTransform; readonly absolute: true },
  onFrameComposed?: (placeId: string) => void,
): ReadonlyMap<string, IAutoMovieRigidTransform> {
  const worldFrames = new Map<string, IAutoMovieRigidTransform>();
  const identityFrame: IAutoMovieRigidTransform = environmentFrame();

  for (const node of tree.order) {
    const parentWorld: IAutoMovieRigidTransform =
      node.parent !== null
        ? (worldFrames.get(node.parent) ?? identityFrame)
        : identityFrame;
    const supplied = partFrameAtInstant(node, parentWorld);
    const carrierWorld: IAutoMovieRigidTransform =
      "absolute" in supplied
        ? supplied.frame
        : composeRigid(parentWorld, supplied);
    const world: IAutoMovieRigidTransform = composeRigid(
      carrierWorld,
      node.restOffset,
    );
    worldFrames.set(node.id, world);
    onFrameComposed?.(node.id);
  }

  return worldFrames;
}

function composeRigid(
  outer: IAutoMovieRigidTransform,
  inner: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const offset = rotateVector(outer.rotation, inner.position);
  return {
    position: {
      x: outer.position.x + offset.x,
      y: outer.position.y + offset.y,
      z: outer.position.z + offset.z,
    },
    rotation: multiply(outer.rotation, inner.rotation),
  };
}
