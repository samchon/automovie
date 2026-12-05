import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import type { IPhysicalSettlingBox } from "./IPhysicalSettlingBox";
import type { IPhysicalSettlingCollider } from "./IPhysicalSettlingCollider";
import type { IPhysicalSettlingContext } from "./IPhysicalSettlingContext";

/**
 * Prepare every collider but the floor's, in creation order, each read with
 * its bounds at its current pose.
 */
export function preparePhysicalSettlingBoxes(context: IPhysicalSettlingContext): {
  entries: readonly IPhysicalSettlingCollider[];
  read: () => IPhysicalSettlingBox[];
} {
  const entries: IPhysicalSettlingCollider[] = context.world.colliders
    .filter(
      (collider: AutoMovieEngineXpbdCollider): boolean =>
        context.bound.colliders[collider.handle]?.body !== "floor",
    )
    .map((collider: AutoMovieEngineXpbdCollider): IPhysicalSettlingCollider => ({
      owner: context.bound.owners[collider.handle] ?? -1,
      collider,
    }));
  return {
    entries,
    read: (): IPhysicalSettlingBox[] =>
      entries.map(
        ({ owner, collider }: IPhysicalSettlingCollider): IPhysicalSettlingBox => ({
          owner,
          box: collider.bounds(),
        }),
      ),
  };
}
