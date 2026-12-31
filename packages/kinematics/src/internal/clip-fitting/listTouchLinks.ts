import type { IAutoMovieTrack } from "@automovie/interface";

import type { IClipLink } from "./IClipLink";
import type { IClipTouch } from "./IClipTouch";
import type { IContactCurve } from "./IContactCurve";
import type { partitionTouchTracks } from "./partitionTouchTracks";

interface IPlan {
  readonly links: readonly IClipLink[];
  readonly point: number;
  readonly support: number;
  readonly curves?: Map<IAutoMovieTrack, Map<number, IContactCurve>>;
  partition?: ReturnType<typeof partitionTouchTracks>;
}

/** Pack both ancestor paths in source order, leaving the world at −1. */
export function listTouchLinks(
  links: readonly IClipLink[],
  { point, support }: Pick<IClipTouch, "point" | "support">,
  repeated: boolean = true,
): IPlan {
  const ancestors: Map<number, IClipLink> = new Map();
  for (const spot of [point, support]) {
    let index: number = spot.link;
    while (index >= 0 && !ancestors.has(index)) {
      const link: IClipLink = links[index]!;
      ancestors.set(index, link);
      index = link.parent;
    }
  }
  const indices: Map<number, number> = new Map([[-1, -1]]);
  const packed: IClipLink[] = [];
  for (const index of [...ancestors.keys()].sort((a, b) => a - b)) {
    const link: IClipLink = ancestors.get(index)!;
    const parent: number = indices.get(link.parent)!;
    indices.set(index, packed.length);
    packed.push(parent === link.parent ? link : { ...link, parent });
  }
  return {
    links: packed, point: indices.get(point.link)!, support: indices.get(support.link)!,
    ...(repeated && { curves: new Map<IAutoMovieTrack, Map<number, IContactCurve>>() }),
  };
}
