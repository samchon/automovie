import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMoviePhysicalShape, IAutoMovieRigSolid, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanPolygonContactProfile } from "./IHumanPolygonContactProfile";
import type { overlappingParts } from "./overlappingParts";

/**
 * The links of the rig of a person that have solids, as they lie in the T-pose, each with the next
 * one above it that has solids.
 *
 * In the T-pose every link has the axes of the figure, so the way from a parent to its child is the
 * place of the joint.
 */
export function restingLinks(
  { links, joints = [] }: IHumanPolygonContactProfile,
): readonly overlappingParts.IPart[] {
  const shapes: ReadonlyMap<string, readonly IAutoMoviePhysicalShape[]> = new Map(
    links.map(({ id, solids }) => [id, solids.filter(isShape)]),
  );
  const above: ReadonlyMap<string, { readonly parent: string; readonly position: IAutoMovieVector3 }> = new Map(
    joints.map(({ parent, child, frame }) => [child, { parent, position: frame.position }]),
  );
  return links.flatMap(({ id }): readonly overlappingParts.IPart[] => {
    if (!shapes.get(id)!.length) return [];
    let origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let parent: string | null = null;
    for (let joint = above.get(id); joint !== undefined; joint = above.get(joint.parent)) {
      origin = V.add(origin, joint.position);
      if (parent === null && shapes.get(joint.parent)?.length) ({ parent } = joint);
    }
    return [{ bone: id, parent, origin, shapes: shapes.get(id)! }];
  });
}

/** The figure of a person is made of these alone. */
function isShape(solid: IAutoMovieRigSolid): solid is IAutoMoviePhysicalShape {
  return solid.kind === "hull" || solid.kind === "capsule" || solid.kind === "sphere" || solid.kind === "box";
}
