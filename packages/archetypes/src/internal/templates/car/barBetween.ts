import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import type { E } from "./E";
import type { Matter } from "./Matter";
import type { Pt } from "./Pt";
import { leafOf } from "./leafOf";

function anchorOf(pt: Pt): IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMovieModelAnchor, string> {
  return { part: null, offset: { x: pt[0], y: pt[1], z: pt[2] } };
}

export function barBetween(
  from: Pt,
  to: Pt,
  outer: E,
  matter: Matter,
  drawing?: IAutoMoviePartLeaf["drawing"],
): IAutoMoviePartLeaf {
  return leafOf(
    { type: "strut", from: anchorOf(from), to: anchorOf(to), radius: outer },
    matter,
    { drawing },
  );
}
