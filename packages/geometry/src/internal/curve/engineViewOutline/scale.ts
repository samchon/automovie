import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import type { IAutoMovieViewPart } from "../../../geometry/loft/IAutoMovieViewPart";

/** Convert source units, keeping the interpolation coordinate. */
export function scale(
  outline: IAutoMovieViewPart.IOutline,
  stationScale: number,
  valueScale: number,
): IAutoMovieViewPart.IOutline {
  if (
    !Number.isFinite(stationScale) ||
    stationScale <= 0 ||
    !Number.isFinite(valueScale)
  )
    throw new Error("outline unit conversion needs a positive station scale");
  const p: IAutoMovieConstructionOutlineParameter | undefined =
    outline.parameter;
  const converted: IAutoMovieConstructionOutlineParameter | undefined =
    p === undefined
      ? undefined
      : p.type === "root"
        ? { ...p, pole: p.pole * stationScale }
        : {
            ...p,
            bottom: p.bottom * stationScale,
            top: p.top * stationScale,
          };
  const range: IAutoMovieViewPart.IOutline["range"] =
    outline.range === undefined
      ? undefined
      : valueScale >= 0
        ? {
            minimum:
              outline.range.minimum === null
                ? null
                : outline.range.minimum * valueScale,
            maximum:
              outline.range.maximum === null
                ? null
                : outline.range.maximum * valueScale,
          }
        : {
            minimum:
              outline.range.maximum === null
                ? null
                : outline.range.maximum * valueScale,
            maximum:
              outline.range.minimum === null
                ? null
                : outline.range.minimum * valueScale,
          };
  return {
    knots: outline.knots.map(
      (k: IAutoMovieViewPart.IKnot): IAutoMovieViewPart.IKnot => ({
        site: k.site,
        station: k.station * stationScale,
        value: k.value * valueScale,
        ...(k.jet === undefined
          ? {}
          : {
              jet: {
                first: k.jet.first === null ? null : k.jet.first * valueScale,
                second:
                  k.jet.second === null ? null : k.jet.second * valueScale,
              },
            }),
      }),
    ),
    ...(converted === undefined ? {} : { parameter: converted }),
    ...(range === undefined ? {} : { range }),
  };
}
