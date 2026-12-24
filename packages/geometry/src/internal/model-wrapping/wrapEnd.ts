import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled, dot, subtract } from "../vectors/vector3";
import type { IWrapEnd } from "./IWrapEnd";
import type { IWrapSection } from "./IWrapSection";

// On a convex polygon the visible edges form one chain. Its two end
// vertices are the supporting tangencies. An interior point reaches the
// boundary first on the plane with least slack (the inscribed ball there).
export function wrapEnd(
  { ring, normals }: IWrapSection, point: IAutoMovieVector3,
): IWrapEnd {
  let best: number = -Infinity;
  let nearest: number = -1;
  const visible: boolean[] = [];
  for (let i: number = 0; i < ring.length; ++i) {
    const a: IAutoMovieVector3 = ring[i]!;
    const side: number = dot(normals[i]!, subtract(point, a));
    visible.push(side > 0);
    if (side > best) {
      best = side;
      nearest = i;
    }
  }
  if (best <= 0) {
    const p: IAutoMovieVector3 = addScaled(point, normals[nearest]!, -best);
    const a: IAutoMovieVector3 = ring[nearest]!;
    const d: IAutoMovieVector3 = subtract(
      ring[(nearest + 1) % ring.length]!,
      a,
    );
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
  if (entry < 0 || exit < 0)
    throw new RangeError("Cannot resolve the strap's tangents to the cut");
  return { point, entry, exit, exterior: true };
}
