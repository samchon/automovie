import type { IHumanSkinNode } from "./IHumanSkinNode";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import type { IHumanSurface } from "./IHumanSurface";
import { keepOuterSkin } from "./keepOuterSkin";
import { meshHumanSurface } from "./meshHumanSurface";

/** Keep the connected outer skin of the assembled person and report every discarded sheet. */
export function buildHumanSurface(
  assembly: IHumanSkinNode,
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
): IHumanSurface {
  return keepOuterSkin(meshHumanSurface(assembly, sketches));
}
