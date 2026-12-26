import type { IAutoMovieVector3 } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { addScaled, dot, subtract } from "../vectors/vector3";
import type { IWrapEnd } from "./IWrapEnd";
import type { IWrapSection } from "./IWrapSection";

// On a convex polygon the visible edges form one chain. Its two end
// vertices are the supporting tangencies. An interior point reaches the
// boundary first on the plane with least slack (the inscribed ball there);
// when two adjacent planes tie within weld rounding (such as a corner on a
// symmetric facet ring), project to their shared offset corner symmetrically.
export function wrapEnd(
  { ring, normals }: IWrapSection, point: IAutoMovieVector3,
): IWrapEnd {
  const n: number = ring.length;
  let best: number = -Infinity;
  let nearest: number = -1;
  const sides: Float64Array = new Float64Array(n);
  const visible: boolean[] = new Array<boolean>(n);
  for (let i: number = 0; i < n; ++i) {
    const a: IAutoMovieVector3 = ring[i]!;
    const side: number = dot(normals[i]!, subtract(point, a));
    sides[i] = side;
    visible[i] = side > 0;
    if (side > best) {
      best = side;
      nearest = i;
    }
  }
  if (best <= 0) {
    let reach: number = Math.max(
      Math.abs(point.x),
      Math.abs(point.y),
      Math.abs(point.z),
    );
    for (let i: number = 0; i < n; ++i) {
      const v: IAutoMovieVector3 = ring[i]!;
      reach = Math.max(reach, Math.abs(v.x), Math.abs(v.y), Math.abs(v.z));
    }
    const tol: number = weldDistance(reach);
    let tiedCount: number = 0;
    let firstTied: number = -1;
    let secondTied: number = -1;
    for (let i: number = 0; i < n; ++i) {
      if (best - sides[i]! <= tol) {
        ++tiedCount;
        if (tiedCount === 1) firstTied = i;
        else if (tiedCount === 2) secondTied = i;
      }
    }
    if (tiedCount === 2) {
      const nextOfFirst: number = (firstTied + 1) % n;
      const nextOfSecond: number = (secondTied + 1) % n;
      if (secondTied === nextOfFirst || firstTied === nextOfSecond) {
        const corner: number =
          secondTied === nextOfFirst ? secondTied : firstTied;
        return {
          point: ring[corner]!,
          entry: corner,
          exit: corner,
          exterior: false,
        };
      }
    }
    const p: IAutoMovieVector3 = addScaled(point, normals[nearest]!, -best);
    const a: IAutoMovieVector3 = ring[nearest]!;
    const d: IAutoMovieVector3 = subtract(
      ring[(nearest + 1) % n]!,
      a,
    );
    const share: number = dot(subtract(p, a), d) / dot(d, d);
    const at: number = nearest + Math.min(1, Math.max(0, share));
    return { point: p, entry: at, exit: at, exterior: false };
  }
  let entry: number = -1;
  let exit: number = -1;
  for (let i: number = 0; i < n; ++i) {
    const before: boolean = visible[(i + n - 1) % n]!;
    if (before && !visible[i]) entry = i;
    if (!before && visible[i]) exit = i;
  }
  if (entry < 0 || exit < 0)
    throw new RangeError("Cannot resolve the strap's tangents to the cut");
  return { point, entry, exit, exterior: true };
}
