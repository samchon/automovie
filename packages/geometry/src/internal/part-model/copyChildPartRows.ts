import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { ISubtreePart } from "../model-compiler/ISubtreePart";
import { allocateId } from "./allocateId";
import { copyChildPartRow } from "./copyChildPartRow";

import type { ICopyChildPartRowsContext } from "./ICopyChildPartRowsContext";

/** Copy one child's rows and solids once into the parent, returning the id map. */
export function copyChildPartRows(
  subParts: readonly ISubtreePart[],
  context: ICopyChildPartRowsContext,
): Map<string, string> {
  const partIdMap: Map<string, string> = new Map();
  for (const p of subParts) {
    const newId: string = allocateId(context.usedNames, `${context.label}:${p.id}`);
    partIdMap.set(p.id, newId);
    const targetLink: string = context.mapLink(p.link);
    const isRoot: boolean = p.link === context.rootLink;
    const newSolids: IAutoMoviePhysicalShape[] =
      p.solids.length === 0
        ? []
        : isRoot
          ? p.solids.map((s) => ({
              ...s,
              id: p.solids.length === 1 ? newId : allocateId(context.usedNames, `${newId}#s`),
              transform: context.getRootMount()(s.transform),
            }))
          : p.solids.map((s) => ({
              ...s,
              id: p.solids.length === 1 ? newId : allocateId(context.usedNames, `${newId}#s`),
            }));
    if (p.geometry.type === "mesh" && p.geometry.mesh.targets?.length)
      context.targeted.push(context.target.length);
    context.target.push(copyChildPartRow(
      p,
      newId,
      targetLink,
      context.mapFrame(p.link, p.frameInLink),
      p.material !== null
        ? (context.materialIdMap?.get(p.material) ?? p.material)
        : null,
      newSolids,
    ));
  }
  return partIdMap;
}
