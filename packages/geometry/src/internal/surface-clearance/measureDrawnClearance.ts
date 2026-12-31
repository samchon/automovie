import type {
  IAutoMovieModelPart,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import { inverse } from "../rigid-transforms/rigidTransform/inverse";
import type { IOutsideSolid } from "./IOutsideSolid";
import type { ISkinClearance } from "./ISkinClearance";
import { linkSolids } from "./linkSolids";
import { partOutside } from "./partOutside";
import { skinDrawn } from "./skinDrawn";

/**
 * Measure for each rig link how far its drawn rigid, skinned, and bone-attached surfaces
 * stand outside its convex solids, metres.
 *
 * A link without measurable convex solids below its surface is omitted from the result, as
 * is `rootLinkId` when any drawn part is unplaced or references an unknown bone.
 */
export function measureDrawnClearance(params: {
  readonly links: readonly IAutoMovieRigLink[];
  readonly frames: ReadonlyMap<string, IAutoMovieRigidTransform>;
  readonly rootLinkId: string;
  readonly partsByLink: ReadonlyMap<string, readonly string[]>;
  readonly placedPartIds: ReadonlySet<string>;
  readonly drawing: readonly IAutoMovieModelPart[];
  readonly skinRig?: IAutoMovieSkinRig | null;
}): Readonly<Record<string, number>> {
  const {
    links,
    frames,
    rootLinkId,
    partsByLink,
    placedPartIds,
    drawing,
    skinRig = null,
  } = params;
  const rigid: readonly IAutoMovieModelPart[] = drawing.filter(
    (part: IAutoMovieModelPart): boolean => !isDeformingPart(part),
  );
  const bent: readonly IAutoMovieModelPart[] = drawing.filter(isDeformingPart);
  const drawn: ReadonlyMap<string, IAutoMovieModelPart> = new Map(
    rigid.map((part: IAutoMovieModelPart): [string, IAutoMovieModelPart] => [
      part.id,
      part,
    ]),
  );
  const solidsByLink: ReadonlyMap<string, readonly IOutsideSolid[]> =
    linkSolids(links);
  const skinned: ISkinClearance =
    bent.length > 0
      ? skinDrawn(
          links,
          bent,
          skinRig,
          frames,
          solidsByLink,
          new Map(
            [...partsByLink].flatMap(([link, parts]) =>
              parts.map((part): [string, string] => [part, link]),
            ),
          ),
        )
      : { far: new Map<string, number>(), lost: false };
  const lost: boolean =
    skinned.lost ||
    rigid.some(
      (part: IAutoMovieModelPart): boolean => !placedPartIds.has(part.id),
    );
  const far: Record<string, number> = {};
  for (const link of links) {
    const frame: IAutoMovieRigidTransform | undefined = frames.get(link.id);
    const bentMost: number | undefined = skinned.far.get(link.id);
    if (
      (frame === undefined && bentMost === undefined) ||
      (lost && link.id === rootLinkId)
    )
      continue;
    const solids: readonly IOutsideSolid[] = solidsByLink.get(link.id) ?? [];
    let most: number = bentMost ?? 0;
    if (frame !== undefined) {
      const toLink: IAutoMovieRigidTransform = inverse(frame);
      for (const id of partsByLink.get(link.id) ?? []) {
        const part: IAutoMovieModelPart | undefined = drawn.get(id);
        if (part === undefined) continue;
        const own: readonly IOutsideSolid[] = solids.filter(
          (solid: IOutsideSolid): boolean => solid.id === id,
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

function isDeformingPart({
  attachedBone,
  geometry,
}: IAutoMovieModelPart): boolean {
  return (
    attachedBone !== null ||
    (geometry.type === "mesh" && geometry.mesh.skin !== null)
  );
}
