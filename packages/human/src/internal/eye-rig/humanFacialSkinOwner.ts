import { HUMAN_MOUTH_LINING_OWNERS } from "../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import { pickHumanSurfaceOwners } from "../skin-rig/pickHumanSurfaceOwners";

const WALLS: ReadonlySet<string> = pickHumanSurfaceOwners(
  ({ opening }) => opening !== undefined,
);

/** Whether a surface owner is outer skin that a lid can pull, and no lining. */
export function humanFacialSkinOwner(owner: string): boolean {
  return !WALLS.has(owner) && !HUMAN_MOUTH_LINING_OWNERS.has(owner);
}
