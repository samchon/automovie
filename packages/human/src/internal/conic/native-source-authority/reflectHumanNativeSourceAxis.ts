import type {
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

/**
 * A right-handed reflected chart reverses its local v as well as phase.
 */
export function reflectHumanNativeSourceAxis(
  axis: IAutoMovieViewAxis.IAxis,
): IAutoMovieViewAxis.IAxis {
  function flip(
    p: readonly number[],
    sign: number,
  ): [number, number, number] {
    return [sign * p[0]!, sign * p[1]!, -sign * p[2]!];
  }
  function frame(
    f: IAutoMovieLoftSectionFrame,
  ): IAutoMovieLoftSectionFrame {
    return ({
      origin: flip(f.origin, 1),
      u: flip(f.u, 1),
      v: flip(f.v, -1),
    });
  }
  return {
    at: (s: number): IAutoMovieLoftSectionFrame => frame(axis.at(s)),
    jet: (
      s: number,
      p: Parameters<NonNullable<IAutoMovieViewAxis.IAxis["jet"]>>[1],
    ): IAutoMovieViewAxisJet.IJet | null => {
      const jet: IAutoMovieViewAxisJet.IJet | null = axis.jet?.(s, p) ?? null;
      return jet === null
        ? null
        : {
            value: frame(jet.value),
            first: frame(jet.first),
            second: frame(jet.second),
          };
    },
  };
}
