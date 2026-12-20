import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled, dot, normalize, subtract } from "../vectors/vector3";
import type { IWrapEnd } from "./IWrapEnd";

// On a convex polygon the visible edges form one chain. Its two end
// vertices are the supporting tangencies. An interior point reaches the
// boundary first on the plane with least slack (the inscribed ball there).
export function wrapEnd(
  ring: readonly IAutoMovieVector3[], point: IAutoMovieVector3,
): IWrapEnd {
  let best: number = -Infinity;
  let nearest: number = -1;
  let normal: IAutoMovieVector3;
  const visible: boolean[] = [];
  for (let i: number = 0; i < ring.length; ++i) {
    const a: IAutoMovieVector3 = ring[i]!;
    const d: IAutoMovieVector3 = subtract(ring[(i + 1) % ring.length]!, a);
    const n: IAutoMovieVector3 = normalize({ x: d.z, y: 0, z: -d.x });
    const side: number = dot(n, subtract(point, a));
    visible.push(side > 0);
    if (side > best) {
      best = side;
      nearest = i;
      normal = n;
    }
  }
  if (best <= 0) {
    const p: IAutoMovieVector3 = addScaled(point, normal!, -best);
    const a: IAutoMovieVector3 = ring[nearest]!;
    const d: IAutoMovieVector3 = subtract(ring[(nearest + 1) % ring.length]!, a);
    const share: number = dot(subtract(p, a), d) / dot(d, d);
    const at: number = nearest + Math.min(1, Math.max(0, share));
    return { point: p, entry: at, exit: at, exterior: false };
  }
  let entry: number = -1;
  let exit: number = -1;
  for (let i: number = 0; i < ring.length; ++i) {
    const before: boolean = visible[(i + ring.length - 1) % ring.length]!;
    if (before && !visible[i]) entry = i;
    if (!before && visible[i]) exit = i;
  }
  if (entry < 0 || exit < 0) throw new RangeError("Cannot resolve the strap's tangents to the cut");
  return { point, entry, exit, exterior: true };
}
