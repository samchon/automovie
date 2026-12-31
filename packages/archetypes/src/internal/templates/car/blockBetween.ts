import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { Matter } from "./Matter";
import type { Pt } from "./Pt";
import { diff } from "./diff";
import { half } from "./half";
import { leafOf } from "./leafOf";
import { sum } from "./sum";

export function blockBetween(
  lo: Pt,
  hi: Pt,
  matter: Matter,
  drawing?: IAutoMoviePartLeaf["drawing"],
): { readonly leaf: IAutoMoviePartLeaf; readonly center: Pt } {
  const width = diff(hi[0], lo[0]);
  const height = diff(hi[1], lo[1]);
  const depth = diff(hi[2], lo[2]);
  const center: Pt = [half(sum(lo[0], hi[0])), half(sum(lo[1], hi[1])), half(sum(lo[2], hi[2]))];
  return {
    center,
    leaf: leafOf({ type: "box", width, height, depth }, matter, { drawing }),
  };
}
