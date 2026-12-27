import type {
  IAutoMovieModelShapePattern,
  IAutoMovieVector2,
} from "@automovie/interface";

import { FormFailure } from "../model-form/FormFailure";
import { planarRegionFailure } from "../planar-region/planarRegionFailure";
import type { INetPanel } from "./INetPanel";
import type { INetRing } from "./INetRing";
import { netGaps } from "./netGaps";
import { netRing } from "./netRing";

/** Strings in a flat opening, each from edge to edge. */
export function openingPanel(
  { outline, holes = [] }: IAutoMovieModelShapePattern.IOpening,
): INetPanel {
  const outer: INetRing = netRing(outline);
  const inner: readonly INetRing[] = holes.map(netRing);
  const failure = planarRegionFailure(
    { outer: outer.points, holes: inner.map(({ points }) => points) },
    "net opening",
  );
  if (failure) throw new FormFailure("model.net", failure.errors);
  return {
    at: ({ x, y }) => ({ x, y, z: 0 }),
    normal: () => ({ x: 0, y: 0, z: 1 }),
    bends: [],
    lay: (family) => {
      const { x, y } = family.along;
      const length: number = Math.sqrt(x * x + y * y);
      if (!(length > 0))
        throw new RangeError("Strings need a way to run along");
      const normal: IAutoMovieVector2 = { x: y / length, y: -x / length };
      const [low, high] = outer.span(normal);
      const gaps: number = netGaps(family, high - low);
      const strings: INetPanel.IString[] = [];
      for (let i: number = 1; i < gaps; ++i) {
        const at: number = low + (high - low) * (i / gaps);
        const places: IAutoMovieVector2[] = [outer, ...inner].flatMap((ring) => ring.cut(normal, at));
        const way = (p: IAutoMovieVector2): number => p.x * x + p.y * y;
        places.sort((a, b) => way(a) - way(b));
        for (let j: number = 1; j < places.length; j += 2)
          if (way(places[j]!) > way(places[j - 1]!))
            strings.push({ from: places[j - 1]!, to: places[j]!, closed: false });
      }
      return {
        number: (p) => (normal.x * p.x + normal.y * p.y - low) / (high - low) * gaps,
        strings,
        knotted: false,
      };
    },
  };
}
