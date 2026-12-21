import type {
  AutoMovieVector2Tuple,
  IAutoMovieLoftRelief,
  IAutoMovieViewAxis,
  IAutoMovieViewPart,
  IAutoMovieViewPartTop,
} from "@automovie/interface";

import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/body/surface/AutoMovieHumanNativeScaleProfile";
import { humanNativeScaleProfileConstant } from "../../shape-curves/native-scale-profile/humanNativeScaleProfileConstant";
import { humanNativeSourceLawVarying } from "./humanNativeSourceLawVarying";
import { transformHumanNativeSourceAngle } from "./transformHumanNativeSourceAngle";

/** Build an actual native source under the requested directional scale. */
export function humanNativeSourceLawCreate(
  original: IAutoMovieViewPart,
  axis: IAutoMovieViewAxis.IAxis,
  scale: AutoMovieVector2Tuple | AutoMovieHumanNativeScaleProfile.IScale,
  features: IAutoMovieLoftRelief[],
  centre?: AutoMovieHumanNativeScaleProfile.ICentre,
): IAutoMovieViewPart {
  if (!Array.isArray(scale) && scale.constant === null)
    return humanNativeSourceLawVarying(original, axis, scale, features, centre);
  const [a, b]: AutoMovieVector2Tuple = Array.isArray(scale)
    ? scale
    : scale.constant!;
  if (!(a > 0 && b > 0 && Number.isFinite(a) && Number.isFinite(b)))
    throw new Error("Native section scales must be positive and finite");

  // A constant ratio about a centre line is still a station function, e(s)·(1 - c) + c·f(s), unless the ratio is exactly 1.
  if (centre !== undefined && !(a === 1 && b === 1))
    return humanNativeSourceLawVarying(
      original,
      axis,
      Array.isArray(scale) ? humanNativeScaleProfileConstant(scale) : scale,
      features,
      centre,
    );
  function coordinate(
    source: IAutoMovieViewPart.IOutline,
    factor: number,
  ): IAutoMovieViewPart.IOutline {
    function scaled(x: number): number {
      const product: number = x * factor;
      if (!Number.isFinite(product))
        throw new Error("Native scaled coordinate is not representable");
      return product;
    }
    return factor === 1
      ? source
      : {
          ...source,
          knots: source.knots.map(
            (k: IAutoMovieViewPart.IKnot): IAutoMovieViewPart.IKnot => ({
              ...k,
              value: scaled(k.value),
              ...(k.jet === undefined
                ? {}
                : {
                    jet: {
                      first:
                        k.jet.first === null ? null : scaled(k.jet.first),
                      second:
                        k.jet.second === null ? null : scaled(k.jet.second),
                    },
                  }),
            }),
          ),
          ...(source.range === undefined
            ? {}
            : {
                range: {
                  minimum:
                    source.range.minimum === null
                      ? null
                      : scaled(source.range.minimum),
                  maximum:
                    source.range.maximum === null
                      ? null
                      : scaled(source.range.maximum),
                },
              }),
        };
  }
  function quarters<T>(
    items: IAutoMovieViewPart.IQuarters<T>,
    map: (item: T, k: number) => T,
  ): IAutoMovieViewPart.IQuarters<T> {
    return items.map(map) as IAutoMovieViewPart.IQuarters<T>;
  }
  if (original.fullness.kind !== "top")
    throw new Error(
      "Native section controls require a complete top source",
    );
  const top: IAutoMovieViewPartTop = original.fullness;
  function split(
    part: IAutoMovieViewPart.ISplit,
  ): IAutoMovieViewPart.ISplit {
    return ({
      u: coordinate(part.u, a),
      v: coordinate(part.v, b),
      angle: transformHumanNativeSourceAngle(part.angle, a, b,
        Array.isArray(scale) ? [] : scale.breaks),
      shoulder: part.shoulder,
    });
  }
  return {
    ...original,
    axis,
    front: {
      positive: coordinate(original.front.positive, a),
      negative: coordinate(original.front.negative, a),
    },
    side: {
      positive: coordinate(original.side.positive, b),
      negative: coordinate(original.side.negative, b),
    },
    fullness: {
      ...top,
      ...(top.touch === undefined
        ? {}
        : {
            touch: quarters(top.touch, (item, q) =>
              coordinate(item, q % 2 === 0 ? b : a),
            ),
          }),
      ...(top.splits === undefined
        ? {}
        : { splits: quarters(top.splits, (item) => split(item)) }),
      ...(top.pieces === undefined
        ? {}
        : { pieces: quarters(top.pieces, (items) => items.map(split)) }),
    },
    ...(features.length === 0
      ? { reliefs: undefined }
      : { reliefs: features }),
  };
}
