import { AutoMovieGeometryViewOutline } from "@automovie/geometry";
import type {
  IAutoMovieConstructionAxis,
  IAutoMovieConstructionFullness,
  IAutoMovieConstructionOutline,
  IAutoMovieConstructionOutlinePair,
  IAutoMovieConstructionView,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_CONSTRUCTION_VIEW_METRES } from "./HUMAN_CONSTRUCTION_VIEW_METRES";
import { humanConstructionViewLength } from "./humanConstructionViewLength";

/**
 * The view record.
 *
 * @param part The operator's part, millimetres.
 * @param axis The part's axis record, metres, naming the frame the part was lofted in.
 * @returns The view, metres.
 */
export function humanConstructionViewOf(
  part: IAutoMovieViewPart,
  axis: IAutoMovieConstructionAxis,
): IAutoMovieConstructionView {
  return {
    type: "view",
    name: part.name,
    axis,
    stations: part.stations.map(
      (s: number): number => s * HUMAN_CONSTRUCTION_VIEW_METRES,
    ),
    front: pair(part.front),
    side: pair(part.side),
    fullness: fullness(part.fullness),
    pole: part.pole ?? "open",
    order: part.order,
    samples: part.samples,
  };
}

/**
 * A complete share-valued curve: station/parameter lengths change units; values, normalized-parameter jets and ranges keep theirs.
 */
function share(
  outline: IAutoMovieViewPart.IOutline,
): IAutoMovieConstructionOutline {
  return AutoMovieGeometryViewOutline.scale(
    outline,
    HUMAN_CONSTRUCTION_VIEW_METRES,
    1,
  );
}

/**
 * A view's two edges in metres.
 */
function pair(
  p: IAutoMovieViewPart.IPair,
): IAutoMovieConstructionOutlinePair {
  return {
    positive: humanConstructionViewLength(p.positive),
    negative: humanConstructionViewLength(p.negative),
  };
}

/**
 * Four quarters' share curves.
 */
function quarters(
  q: IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IOutline>,
): [
  IAutoMovieConstructionOutline,
  IAutoMovieConstructionOutline,
  IAutoMovieConstructionOutline,
  IAutoMovieConstructionOutline,
] {
  return [share(q[0]), share(q[1]), share(q[2]), share(q[3])];
}

/**
 * The fullness owner as the tree's record.
 */
function fullness(
  f: IAutoMovieViewPart.IFullness,
): IAutoMovieConstructionFullness {
  switch (f.kind) {
    case "girth":
      return {
        type: "girth",
        girth: humanConstructionViewLength(f.girth),
        departures:
          f.departures === undefined ? null : quarters(f.departures),
      };
    case "shoulder":
      return {
        type: "shoulder",
        shoulder: share(f.shoulder),
        departures:
          f.departures === undefined ? null : quarters(f.departures),
      };
    case "top":
      return { type: "top", shoulders: quarters(f.shoulders) };
  }
}
