import { humanBranches } from "./humanBranches";

/** The bones of the fingers, each with its side. The table of the branches names them. */
export const HUMAN_PHALANGES: ReadonlyMap<string, "left" | "right"> = phalanges();

function phalanges(): Map<string, "left" | "right"> {
  const bones: Map<string, "left" | "right"> = new Map();
  humanBranches((region, side, _parent, stations): void => {
    if (region !== "finger" || side === null) return;
    for (const bone of stations.flat()) bones.set(bone, side);
  });
  return bones;
}
