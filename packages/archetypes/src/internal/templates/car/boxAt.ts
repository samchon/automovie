import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { E } from "./E";
import type { Frame } from "./Frame";
import type { Matter } from "./Matter";
import type { Pt } from "./Pt";
import type { Site } from "./Site";
import { identityFrame } from "./identityFrame";
import { leafOf } from "./leafOf";

export function boxAt(
  size: readonly [E, E, E],
  center: Pt,
  matter: Matter,
  options?: {
    readonly frame?: Frame;
    readonly sites?: Readonly<Record<string, Site>>;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  },
): IAutoMoviePartLeaf {
  const [width, height, depth] = size;
  const f = options?.frame ?? identityFrame(center);
  return leafOf({ type: "box", width, height, depth }, matter, {
    baseFrame: { ...f, xyz: [0, 0, 0] },
    sites: options?.sites,
    drawing: options?.drawing,
  });
}
