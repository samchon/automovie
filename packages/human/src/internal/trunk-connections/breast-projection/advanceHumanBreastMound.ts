import type {
  IAutoMovieLoftRelief,
  IAutoMovieViewPart,
} from "@automovie/interface";

/**
 * Advance a native conic breast loft rigidly along its unchanged course by
 * translating every station, pole parameter, and relief interval by `advanceMm`
 * (`Derived` material-coordinate shift).
 */
export function advanceHumanBreastMound(
  part: IAutoMovieViewPart,
  advanceMm: number,
): IAutoMovieViewPart {
  function outline(
    line: IAutoMovieViewPart.IOutline,
  ): IAutoMovieViewPart.IOutline {
    const p: IAutoMovieViewPart.IOutline["parameter"] = line.parameter;
    const parameter: IAutoMovieViewPart.IOutline["parameter"] =
      p === undefined
        ? undefined
        : p.type === "root"
          ? { ...p, pole: p.pole + advanceMm }
          : { ...p, bottom: p.bottom + advanceMm, top: p.top + advanceMm };
    return {
      ...line,
      parameter,
      knots: line.knots.map(
        (knot: IAutoMovieViewPart.IKnot): IAutoMovieViewPart.IKnot => ({
          ...knot,
          station: knot.station + advanceMm,
        }),
      ),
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
  const owner: IAutoMovieViewPart["fullness"] = part.fullness;
  if (owner.kind !== "top")
    throw new Error("mammary attachment requires the native conic outlines");
  return {
    ...part,
    stations: part.stations.map((station: number): number => station + advanceMm),
    front: pair(part.front),
    side: pair(part.side),
    fullness: {
      ...owner,
      shoulders: quarters(owner.shoulders, outline),
      touch: owner.touch && quarters(owner.touch, outline),
      splits: owner.splits && quarters(owner.splits, split),
      pieces:
        owner.pieces &&
        quarters(
          owner.pieces,
          (
            pieces: readonly IAutoMovieViewPart.ISplit[],
          ): IAutoMovieViewPart.ISplit[] =>
            pieces.map(split),
        ),
    },
    reliefs: part.reliefs?.map(
      (relief: IAutoMovieLoftRelief): IAutoMovieLoftRelief => ({
        ...relief,
        stations: {
          start: relief.stations.start + advanceMm,
          end: relief.stations.end + advanceMm,
        },
      }),
    ),
  };
}
