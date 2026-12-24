import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { ITrackSpan } from "../motion-measuring/ITrackSpan";
import { dotRange } from "../motion-measuring/dotRange";
import { lengthRange } from "../motion-measuring/lengthRange";
import { rateControls } from "../motion-measuring/rateControls";
import { shareAlong } from "./shareAlong";

/**
 * Enclose by how much the speed of the second frame grows per second: the part of its
 * acceleration along its velocity.
 *
 * A frame at rest has no such direction. When it sets out its speed grows by the whole
 * acceleration, and when it comes to rest it falls by the whole one.
 */
export function encloseGain(
  { place, placeErrors, seconds }: ITrackSpan,
): IEnclosed {
  const speeds: readonly (readonly number[])[] = rateControls(place, seconds);
  const gains: readonly (readonly number[])[] = rateControls(speeds, seconds);
  const [, off, bent] = placeErrors;
  const [, whole] = lengthRange(gains, bent);
  const [least, most] = shareAlong(
    dotRange(speeds, off, gains, bent),
    lengthRange(speeds, off),
    whole,
  );
  const at = (index: 0 | -1, rest: 1 | -1): number => {
    const [v, a] = [speeds, gains].map((one) =>
      one.map((axis) => axis.at(index)!),
    );
    const speed: number = Math.sqrt(v!.reduce((sum, one) => sum + one ** 2, 0));
    if (speed === 0)
      return rest *
      Math.sqrt(a!.reduce((sum, one) => sum + one ** 2, 0));
    return v!.reduce((sum, one, axis) => sum + one * a![axis]!, 0) / speed;
  };
  return { least, most, first: at(0, 1), last: at(-1, -1) };
}
