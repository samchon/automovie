import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { prepareLoftCurves } from "./prepareLoftCurves";
import { prepareLoftNormals } from "./prepareLoftNormals";
import { prepareLoftSolid } from "./prepareLoftSolid";

/**
 * Loft each sketch when its solid is first asked for, and give the same solid from then on.
 * The solids live as long as the function.
 *
 * @param normals Collects a reader of the exact normals for each solid. It shares the curves of
 *   the solid and solves nothing before it is called.
 */
export function createLoftSolids(
  retainSections: boolean,
  normals?: Map<ILoftSolid, ReturnType<typeof prepareLoftNormals>>,
): (sketch: ILoftSolidSketch) => ILoftSolid {
  const solids: Map<ILoftSolidSketch, ILoftSolid> = new Map();
  return (sketch) => {
    const known: ILoftSolid | undefined = solids.get(sketch);
    if (known) return known;
    const curves: ReturnType<typeof prepareLoftCurves> = prepareLoftCurves(sketch);
    const solid: ILoftSolid = prepareLoftSolid(sketch, false, retainSections, curves);
    solids.set(sketch, solid);
    normals?.set(solid, prepareLoftNormals(curves, solid));
    return solid;
  };
}
