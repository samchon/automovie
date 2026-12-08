import type { IAutoMovieViewPart } from "@automovie/interface";

// Translate material addresses on the unchanged course. In particular, a
// pole parameter must advance with its scalar knots and declared pole.
export function humanF1BreastProjectionAdvance(
  part: IAutoMovieViewPart,
  advance: number,
): IAutoMovieViewPart {
  function outline(
    line: IAutoMovieViewPart.IOutline,
  ): IAutoMovieViewPart.IOutline {
    const p = line.parameter;
    const parameter = p === undefined
      ? undefined
      : p.type === "root"
        ? { ...p, pole: p.pole + advance }
        : { ...p, bottom: p.bottom + advance, top: p.top + advance };
    return {
      ...line,
      parameter,
      knots: line.knots.map((knot) => ({
        ...knot,
        station: knot.station + advance,
      })),
    };
  }
  function pair(view: IAutoMovieViewPart.IPair): IAutoMovieViewPart.IPair {
    return {
      positive: outline(view.positive),
      negative: outline(view.negative),
    };
  }
  function quarters<T, U>(
    values: IAutoMovieViewPart.IQuarters<T>,
    map: (value: T) => U,
  ): IAutoMovieViewPart.IQuarters<U> {
    return [map(values[0]), map(values[1]), map(values[2]), map(values[3])];
  }
  function split(piece: IAutoMovieViewPart.ISplit): IAutoMovieViewPart.ISplit {
    return {
      u: outline(piece.u),
      v: outline(piece.v),
      angle: outline(piece.angle),
      shoulder: outline(piece.shoulder),
    };
  }
  const owner = part.fullness;
  if (owner.kind !== "top")
    throw new Error("mammary attachment requires the native conic outlines");
  return {
    ...part,
    stations: part.stations.map((station) => station + advance),
    front: pair(part.front),
    side: pair(part.side),
    fullness: {
      ...owner,
      shoulders: quarters(owner.shoulders, outline),
      touch: owner.touch && quarters(owner.touch, outline),
      splits: owner.splits && quarters(owner.splits, split),
      pieces:
        owner.pieces && quarters(owner.pieces, (pieces) => pieces.map(split)),
    },
    reliefs: part.reliefs?.map((relief) => ({
      ...relief,
      stations: {
        start: relief.stations.start + advance,
        end: relief.stations.end + advance,
      },
    })),
  };
}
