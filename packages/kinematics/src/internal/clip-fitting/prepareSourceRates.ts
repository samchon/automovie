import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieTrack, IAutoMovieVector3 } from "@automovie/interface";

import type { IFrameRates } from "../least-work/IFrameRates";
import { attitudeVariation } from "../least-work/attitudeVariation";
import { curveVariation } from "../least-work/curveVariation";
import { multiplyVariation } from "../least-work/multiplyVariation";
import { turnVariation } from "../least-work/turnVariation";
import type { IClipLink } from "./IClipLink";
import type { ISourceRates } from "./ISourceRates";
import { STILL_RATES } from "./STILL_RATES";
import { cutClipTrack } from "./cutClipTrack";
import { joinRates } from "./joinRates";

/** From this cosine on a linear rotation goes along the chord of its four numbers. */
const NEARLY_PARALLEL: number = 0.9995;

/**
 * Prepare to bound how fast the links of a recording move over a part of it in which no track has a key.
 *
 * The tracks are lines, arcs and cubics there, and each link moves in its parent, so the product rule gives the rates of
 * all of them. A rate is counted over the whole part and not a second, so no part is too short for it. Sizes only lengthen the ways below them. A mirror and the half turns that it leaves change no length.
 */
export function prepareSourceRates(
  links: readonly IClipLink[],
): (start: number, end: number) => ISourceRates {
  return (start, end) => {
    const turn = (track: IAutoMovieTrack): Float64Array => {
      const { coefficients, seconds, arc } = cutClipTrack(track, start, end);
      if (arc !== null && arc.cosine <= NEARLY_PARALLEL)
        return turnVariation(Float64Array.of(0, 2 * AutoMovieGeometryMath.acos(arc.cosine) * arc.share, 0, 0, 0));
      return coefficients.every((value, i) => i % 4 === 0 || value === 0)
        ? STILL_RATES.turn
        : attitudeVariation({ coefficients, seconds });
    };
    const vector = (track: IAutoMovieTrack | null, { x, y, z }: IAutoMovieVector3): Float64Array =>
      track === null
        ? curveVariation({ coefficients: Float64Array.of(x, 0, 0, 0, y, 0, 0, 0, z, 0, 0, 0), seconds: 1 })
        : curveVariation(cutClipTrack(track, start, end));

    const sizes: Map<number, Float64Array | null> = new Map();
    /** Lengths of what a link carries over those in its own axes, or `null` for 1. */
    const sizeOf = (link: number): Float64Array | null => {
      if (link < 0) return null;
      const known: Float64Array | null | undefined = sizes.get(link);
      if (known !== undefined) return known;
      const { parent, rest, scale } = links[link]!;
      const above: Float64Array | null = sizeOf(parent);
      const own: Float64Array | null = scale !== null
        ? curveVariation(cutClipTrack(scale, start, end))
        : rest.scale.x === 1 && rest.scale.y === 1 && rest.scale.z === 1
          ? null
          : Float64Array.of(Math.max(Math.abs(rest.scale.x), Math.abs(rest.scale.y), Math.abs(rest.scale.z)), 0, 0, 0, 0);
      const size: Float64Array | null = above === null ? own : own === null ? above : multiplyVariation(above, own);
      sizes.set(link, size);
      return size;
    };

    const world: Map<number, IFrameRates> = new Map();
    const see = (link: number, from: number): IFrameRates => {
      if (link === from || link < 0) return STILL_RATES;
      const known: IFrameRates | undefined = from < 0 ? world.get(link) : undefined;
      if (known !== undefined) return known;
      const { parent, rest, translation, rotation } = links[link]!;
      const way: Float64Array = vector(translation, rest.translation);
      const size: Float64Array | null = sizeOf(parent);
      const seen: IFrameRates = joinRates(see(parent, from), {
        place: size === null ? way : multiplyVariation(size, way),
        turn: rotation === null ? STILL_RATES.turn : turn(rotation),
      });
      if (from < 0) world.set(link, seen);
      return seen;
    };
    return { turn, link: see };
  };
}
