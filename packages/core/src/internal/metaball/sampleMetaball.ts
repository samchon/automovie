import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshQueryHierarchy,
} from "@automovie/interface";

import type { AutoMovieCoreMetaball } from "../../geometry/AutoMovieCoreMetaball";
import type { IMetaballSupport } from "./IMetaballSupport";

/**
 * Differentiate the compact cubic in normalized coordinates.
 *
 * See Blender 93044e114a5, mball_tessellate.cc, densfunc. With
 * u = (x - centre)/R, differentiating w(1 - u.u)^3 gives -6w q² u/R.
 * Left-first traversal fixes the order of all nonzero additions.
 */
export function sampleMetaball(
  root: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
  point: Readonly<AutoMovieVector3Tuple>,
): AutoMovieCoreMetaball.ISample {
  let density: number = 0;
  let gx: number = 0;
  let gy: number = 0;
  let gz: number = 0;
  function visit(node: IAutoMovieMeshQueryHierarchy<IMetaballSupport>): void {
    for (let axis: number = 0; axis < 3; ++axis)
      if (point[axis]! < node.low[axis]! || point[axis]! > node.high[axis]!)
        return;
    if (node.type === "branch") {
      visit(node.left);
      visit(node.right);
      return;
    }
    for (const { centre, radius, strength } of node.triangles) {
      const x: number = (point[0] - centre[0]!) / radius;
      const y: number = (point[1] - centre[1]!) / radius;
      const z: number = (point[2] - centre[2]!) / radius;
      const q: number = 1 - (x * x + y * y + z * z);
      if (q <= 0) continue;
      density += strength * q * q * q;
      const scale: number = -6 * (strength / radius) * q * q;
      gx += scale * x;
      gy += scale * y;
      gz += scale * z;
    }
  }
  visit(root);
  const length: number = Math.hypot(gx, gy, gz);
  return {
    density,
    gradient: [gx, gy, gz],
    normal: length === 0 ? null : [-gx / length, -gy / length, -gz / length],
    stationaryThreshold: length === 0 && density === 1,
  };
}
