import { IAutoMovieActionTarget } from "@automovie/interface";
import type { IAutoMovieViolationAppendItemsSink } from "@automovie/interface";
import type { ITargetContext } from "./ITargetContext";
import { validateBoneTarget } from "./validateBoneTarget";

/*
 * Check the ids a target carries, answering whether resolution may read it.
 */
export function validateTargetIds(
  context: ITargetContext,
  target: IAutoMovieActionTarget,
  path: string,
  label: string,
): boolean {
  const out: IAutoMovieViolationAppendItemsSink = context.out;
  const initial: number = out.items.length;
  if (target.kind === "bone") {
    validateBoneTarget(context, target.node, target.bone, path);
    return out.items.length === initial;
  }
  if (target.kind === "group") {
    for (let index: number = 0; index < target.nodes.length; index++) {
      const node: string = target.nodes[index]!;
      if (!context.nodePositions.has(node))
        out.push(
          "type",
          `${path}.nodes[${index}]`,
          `${label} group member "${node}" must name a staged placement; omitting an unplaced member would change the authored group centroid`,
          node,
        );
    }
    if (target.formations === undefined) return out.items.length === initial;
    // A formation id must name a unit this shot compiled; otherwise the group
    // would fall back to its nodes and frame one figure instead of the crowd.
    for (let index: number = 0; index < target.formations.length; index++) {
      const formation: string = target.formations[index]!;
      if (!context.formationById.has(formation))
        out.push(
          "type",
          `${path}.formations[${index}]`,
          `${label} group formation "${formation}" is not one of this shot's compiled formations (${
              context.formationById.size === 0
                ? "none were supplied"
                : [...context.formationById.keys()].join(", ")
            })`,
          formation,
        );
    }
    return out.items.length === initial;
  }
  return true;
}
