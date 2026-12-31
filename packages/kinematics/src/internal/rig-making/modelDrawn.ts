import {
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometrySurfaceClearanceOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieModelPart,
  IAutoMovieRigLink,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import { linkParts } from "./linkParts";

/**
 * Measure for each link how far its drawn surface stands outside its solids, metres.
 *
 * Delegates rigid, skinned, and bone-attached surface clearance measurement to
 * `@automovie/geometry`.
 */
export function modelDrawn(
  source: Pick<IModelSource, "entity" | "fixedParts" | "joints" | "lines">,
  links: readonly IAutoMovieRigLink[],
  drawing: readonly IAutoMovieModelPart[],
  skinRig: IAutoMovieSkinRig | null = null,
): Readonly<Record<string, number>> {
  const tree: IModelTree = AutoMovieGeometryRigReadingOperations.modelTree(
    source,
  );
  const partsByLink: ReadonlyMap<string, readonly string[]> = linkParts(
    source,
    tree,
  );
  const placedPartIds: Set<string> = new Set();
  for (let i: number = 0; i < source.lines.length; ++i)
    placedPartIds.add(source.lines[i]!.id);
  for (const partIds of partsByLink.values())
    for (let i: number = 0; i < partIds.length; ++i)
      placedPartIds.add(partIds[i]!);
  return AutoMovieGeometrySurfaceClearanceOperations.measureDrawnClearance({
    links,
    frames: tree.frames,
    rootLinkId: tree.root,
    partsByLink,
    placedPartIds,
    drawing,
    skinRig,
  });
}
