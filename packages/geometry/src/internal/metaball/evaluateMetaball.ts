import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshQueryHierarchy,
} from "@automovie/interface";

import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import type { IEvaluateMetaballObserver } from "./IEvaluateMetaballObserver";
import type { IMetaballSupport } from "./IMetaballSupport";
import { metaballBoundaryGap } from "./metaballBoundaryGap";
import { recoverMetaballGradient } from "./recoverMetaballGradient";

/**
 * Differentiate the compact cubic in normalized coordinates.
 *
 * With u = (x - centre)/R, differentiating w(1 - u.u)^3 gives -6w q² u/R.
 * Left-first traversal fixes the order of all nonzero additions.
 */
export function evaluateMetaball(
  root: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
  point: Readonly<AutoMovieVector3Tuple>,
  gradient?: AutoMovieVector3Tuple,
  observe?: IEvaluateMetaballObserver,
  onScaled?: (direction: AutoMovieVector3Tuple) => void,
): number {
  const px: number = point[0];
  const py: number = point[1];
  const pz: number = point[2];
  const onNodeVisit = observe?.onNodeVisit;
  const onSupportTest = observe?.onSupportTest;
  let density: number = 0;
  let offCentre: boolean = false;
  let magnitude: number = 0;
  let terms: number = 0;
  let gx: number = 0;
  let gy: number = 0;
  let gz: number = 0;
  function visit(node: IAutoMovieMeshQueryHierarchy<IMetaballSupport>): void {
    if (onNodeVisit !== undefined) onNodeVisit();
    const { low, high } = node;
    if (
      px < low[0]! || px > high[0]! ||
      py < low[1]! || py > high[1]! ||
      pz < low[2]! || pz > high[2]!
    )
      return;
    if (node.type === "branch") {
      visit(node.left);
      visit(node.right);
      return;
    }
    for (const support of node.triangles) {
      if (onSupportTest !== undefined) onSupportTest();
      const { centre, radius, strength }: IMetaballSupport = support;
      const x: number = (px - centre[0]!) / radius;
      const y: number = (py - centre[1]!) / radius;
      const z: number = (pz - centre[2]!) / radius;
      const estimate: number = 1 - (x * x + y * y + z * z);
      // Near unit length, rounded differences, divisions, squares and the two
      // additions can obscure the support boundary. Resolve it before either
      // the scalar or the derivative drops a strong interior contribution.
      const q: number | null = Math.abs(estimate) <= 16 * Number.EPSILON
        ? metaballBoundaryGap(px, py, pz, centre, radius)
        : estimate;
      if (q === null) {
        // Even the largest finite coefficient times q² rounds to zero.
        // The direction can still be recovered from the exact numerator.
        offCentre = true;
        continue;
      }
      if (q <= 0) continue;
      density += strength * q * q * q;
      if (!gradient) continue;
      if (px !== centre[0] || py !== centre[1] || pz !== centre[2]) offCentre = true;
      const scale: number = support.derivative * q * q;
      magnitude += Math.abs(scale) * Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
      ++terms;
      gx += scale * x;
      gy += scale * y;
      gz += scale * z;
    }
  }
  visit(root);
  if (gradient) {
    // A small residual after adding opposing supports may consist entirely
    // of rounding error. Allow for the kernel operations and the addition chain.
    const largest: number = Math.max(Math.abs(gx), Math.abs(gy), Math.abs(gz));
    if (offCentre && (largest < MINIMUM_NORMAL_BINARY64 ||
        largest <= (16 + terms) * Number.EPSILON * magnitude)) {
      const scaled: AutoMovieVector3Tuple = recoverMetaballGradient(root, [px, py, pz], gradient, observe);
      onScaled?.(scaled);
      return density;
    }
    gradient[0] = gx;
    gradient[1] = gy;
    gradient[2] = gz;
  }
  return density;
}
