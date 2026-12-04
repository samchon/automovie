import type { IAutoMovieHumanLegProfile } from "@automovie/interface";

export function joined(
  knots: readonly IAutoMovieHumanLegProfile.IKnot[],
  bottom: IAutoMovieHumanLegProfile.IKnot | undefined,
  top: IAutoMovieHumanLegProfile.IKnot | undefined,
): IAutoMovieHumanLegProfile.IKnot[] {
  let out: IAutoMovieHumanLegProfile.IKnot[] = [...knots];
  if (bottom !== undefined) {
    out = out.filter(
      (k: IAutoMovieHumanLegProfile.IKnot): boolean => k.at > bottom.at,
    );
    while (
      out.length >= 2 &&
      out[0]!.at - bottom.at < (out[1]!.at - out[0]!.at) / 2
    )
      out.shift();
    out.unshift(bottom);
  }
  if (top !== undefined) {
    out = out.filter(
      (k: IAutoMovieHumanLegProfile.IKnot): boolean => k.at < top.at,
    );
    while (
      out.length >= 2 &&
      top.at - out[out.length - 1]!.at <
        (out[out.length - 1]!.at - out[out.length - 2]!.at) / 2
    )
      out.pop();
    out.push(top);
  }
  return out;
}
