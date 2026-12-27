import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IEnvironmentState } from "./IEnvironmentState";
import type { IOpeningLeaf } from "./IOpeningLeaf";
import { environmentFrame } from "./environmentFrame";

/**
 * The leaves of an opening as they sweep, each with the leaves that carry it, the
 * nearest first.
 *
 * @param inside Take a frame of the model to the world.
 */
export function leafSweeps(
  leaves: readonly IOpeningLeaf[],
  inside: (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform,
): Omit<IEnvironmentState.ISweeps["leaves"][number], "placement">[] {
  const place = (
    leaf: IOpeningLeaf,
  ): { leaf: IOpeningLeaf; frame: IAutoMovieRigidTransform } =>
    ({ leaf, frame: inside(environmentFrame(leaf.origin)) });
  return leaves.map((leaf) => {
    const carriers: ReturnType<typeof place>[] = [];
    for (
      let at: string | null = leaf.carrier;
      at !== null;
      at = carriers.at(-1)!.leaf.carrier
    )
      carriers.push(place(leaves.find(({ id }) => id === at)!));
    return { ...place(leaf), carriers };
  });
}
