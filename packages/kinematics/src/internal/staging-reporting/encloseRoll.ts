import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { ITrackSpan } from "../motion-measuring/ITrackSpan";
import { dotControls } from "../motion-measuring/dotControls";
import { dotRange } from "../motion-measuring/dotRange";
import { lengthRange } from "../motion-measuring/lengthRange";
import { rateControls } from "../motion-measuring/rateControls";
import { shareAlong } from "./shareAlong";

/**
 * Enclose the turning speed of the second frame about the direction in which it travels, in
 * radians per second.
 *
 * A frame at rest travels in no direction, so its value there is 0 and only the whole turning
 * speed bounds it beside such an instant.
 */
export function encloseRoll(
  { axes, axesErrors, place, placeErrors, seconds }: ITrackSpan,
): IEnclosed {
  const speeds: readonly (readonly number[])[] = rateControls(place, seconds);
  const rates: readonly (readonly number[])[] = rateControls(axes, seconds);
  // Component c of 1/2 sum of d x d' over the three axes d.
  const turning: readonly (readonly number[])[] = [0, 1, 2].map((component) => {
    const [next, after] = [(component + 1) % 3, (component + 2) % 3];
    const own: readonly (readonly number[])[] = [0, 3, 6].flatMap((axis) => [
      axes[axis + next]!,
      axes[axis + after]!.map((one) => -one),
    ]);
    const other: readonly (readonly number[])[] = [0, 3, 6].flatMap((axis) => [
      rates[axis + after]!,
      rates[axis + next]!,
    ]);
    return dotControls(own, other).map((one) => one / 2);
  });
  const together: number = Math.sqrt(3);
  const [off, moved] = [together * axesErrors[0], together * axesErrors[1]];
  const [, fastest] = lengthRange(rates, 0);
  const error: number = (off * fastest + moved * together + off * moved) / 2;
  const [, whole] = lengthRange(turning, error);
  const [least, most] = shareAlong(
    dotRange(turning, error, speeds, placeErrors[1]),
    lengthRange(speeds, placeErrors[1]),
    whole,
  );
  const at = (index: 0 | -1): number => {
    const [w, v] = [turning, speeds].map((one) =>
      one.map((axis) => axis.at(index)!),
    );
    const speed: number = Math.sqrt(v!.reduce((sum, one) => sum + one ** 2, 0));
    return speed === 0
      ? 0
      : w!.reduce((sum, one, axis) => sum + one * v![axis]!, 0) / speed;
  };
  return { least, most, first: at(0), last: at(-1) };
}
