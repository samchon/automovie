import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { AutoMovieEngineSolidVector as V } from "../../geometry/AutoMovieEngineSolidVector";
import type { PrepareSplitForkSkinJet } from "./PrepareSplitForkSkinJet";
import type { PrepareSplitForkSkinVec } from "./PrepareSplitForkSkinVec";

/** Hestenes reflection with two kept-side samples supplies the same 2-jet at station zero. */
export function prepareSplitForkSkinExtend(
  host: IAutoMovieSolidSurface,
  station: number,
  inward: number,
  s: number,
  c: number,
): PrepareSplitForkSkinJet {
  if (inward * s >= 0) return host.jet(station + s, c);
  const edge: PrepareSplitForkSkinJet = host.jet(station, c);
  const a: PrepareSplitForkSkinJet = host.jet(station - s, c);
  const b: PrepareSplitForkSkinJet = host.jet(station - 2 * s, c);
  const sample = (key: keyof PrepareSplitForkSkinJet, x: number, y: number, z: number): PrepareSplitForkSkinVec =>
    V.combine([
      [x, edge[key]],
      [y, a[key]],
      [z, b[key]],
    ]);
  return {
    p: sample("p", 3, -3, 1),
    u: sample("u", 0, 3, -2),
    v: sample("v", 3, -3, 1),
    uu: sample("uu", 0, -3, 4),
    uv: sample("uv", 0, 3, -2),
    vv: sample("vv", 3, -3, 1),
  };
}
