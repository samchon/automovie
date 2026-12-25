import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieModelPart,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import { linkParts } from "./linkParts";
import { modelTree } from "./modelTree";
import { type IOutside, linkSolids, partOutside, skinDrawn } from "./skinDrawn";

/**
 * Measure for each link how far its drawn surface stands outside its solids, metres.
 *
 * The distance from a convex solid is convex along a triangle, so none of its points is
 * farther out than its farthest corner. The nearest solid of that kind gives the bound
 * of the triangle, which is never too small. It is too great where a triangle lies in
 * several solids and in none as a whole.
 *
 * Skinned and bone-attached parts are measured from what their skin weights and rest
 * frames already state, with no new solve. A link without a solid below its surface has
 * no number, nor does the root when a part rides no link.
 */
export function modelDrawn(
  source: Pick<IModelSource, "entity" | "fixedParts" | "joints" | "lines">,
  links: readonly IAutoMovieRigLink[],
  drawing: readonly IAutoMovieModelPart[],
  skinRig: IAutoMovieSkinRig | null = null,
): Readonly<Record<string, number>> {
  const tree: IModelTree = modelTree(source);
  const parts: ReadonlyMap<string, readonly string[]> = linkParts(source, tree);
  const rigid: readonly IAutoMovieModelPart[] = drawing.filter(
    (part) => !bends(part),
  );
  const bent: readonly IAutoMovieModelPart[] = drawing.filter(bends);
  const drawn: ReadonlyMap<string, IAutoMovieModelPart> = new Map(
    rigid.map((part) => [part.id, part]),
  );
  const placed: ReadonlySet<string> = new Set([
    ...source.lines.map((line) => line.id),
    ...[...parts.values()].flat(),
  ]);
  const solidsByLink: ReadonlyMap<string, readonly IOutside[]> = linkSolids(links);
  const skinned = bent.length > 0
    ? skinDrawn(links, bent, skinRig, tree.frames, solidsByLink)
    : { far: new Map<string, number>(), lost: false };
  const lost: boolean = skinned.lost ||
    rigid.some((part) => !placed.has(part.id));
  const far: Record<string, number> = {};
  for (const link of links) {
    const frame: IAutoMovieRigidTransform | undefined = tree.frames.get(
      link.id,
    );
    const bentMost: number | undefined = skinned.far.get(link.id);
    if ((frame === undefined && bentMost === undefined) || (lost && link.id === tree.root))
      continue;
    const solids: readonly IOutside[] = solidsByLink.get(link.id) ?? [];
    let most: number = bentMost ?? 0;
    if (frame !== undefined) {
      const toLink: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(
        frame,
      );
      for (const id of parts.get(link.id) ?? []) {
        const part: IAutoMovieModelPart | undefined = drawn.get(id);
        if (part === undefined) continue;
        const own: readonly IOutside[] = solids.filter(
          (solid) => solid.id === id,
        );
        most = Math.max(
          most,
          partOutside(part, toLink, own.length > 0 ? own : solids),
        );
      }
    }
    if (most < Infinity) far[link.id] = most;
  }
  return far;
}

/** Whether the surface of a part follows a bone or skin weights rather than model-part placement. */
function bends({ attachedBone, geometry }: IAutoMovieModelPart): boolean {
  return attachedBone !== null ||
    (geometry.type === "mesh" && geometry.mesh.skin !== null);
}
