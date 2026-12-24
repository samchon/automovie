import type {
  IAutoMovieMovablePanel,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentFrame } from "./environmentFrame";
import type { openingFill } from "./openingFill";

/**
 * The leaves of an opening as they sweep, each with the leaves that carry it, the
 * nearest first.
 *
 * @param inside Take a frame of the model to the world.
 */
export function leafSweeps(
  { operation, origins, parents }: ReturnType<typeof openingFill>,
  inside: (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform,
): Pick<IEnvironmentState.ISweeps["panels"][number], "leaf" | "frame" | "carriers">[] {
  const panels: readonly IAutoMovieMovablePanel[] = operation?.panels ?? [];
  const frame = (element: string): IAutoMovieRigidTransform =>
    inside(environmentFrame(origins.get(element)!));
  return panels.map((leaf) => {
    const carriers: { motion: IAutoMovieMovablePanel["motion"]; frame: IAutoMovieRigidTransform }[] = [];
    for (let at = parents.get(leaf.element); at !== undefined; at = parents.get(at)) {
      const { motion } = panels.find(({ element }) => element === at)!;
      carriers.push({ motion, frame: frame(at) });
    }
    return { leaf, frame: frame(leaf.element), carriers };
  });
}
