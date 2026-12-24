import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { ITrackSpan } from "../motion-measuring/ITrackSpan";
import { dotControls } from "../motion-measuring/dotControls";
import { dotRange } from "../motion-measuring/dotRange";
import { rateControls } from "../motion-measuring/rateControls";

/**
 * Enclose the turning speed of the second frame about `+Y` of the first one, or its change per
 * second, in radians.
 *
 * The turning speed is `w = 1/2 sum of d x d'` over the three axes `d`, and its change is
 * `1/2 sum of d x d''`, because no axis turns against its own rate. One component of both is one
 * dot product of six numbers, whose errors are those of three axes together.
 */
export function encloseUpright(
  { axes, axesErrors, seconds }: ITrackSpan,
  order: 1 | 2,
): IEnclosed {
  const speeds: readonly (readonly number[])[] = rateControls(axes, seconds);
  const rates: readonly (readonly number[])[] = order === 1
    ? speeds
    : rateControls(speeds, seconds);
  const own: readonly (readonly number[])[] = [0, 3, 6].flatMap((axis) => [
    axes[axis + 2]!,
    axes[axis]!.map((one) => -one),
  ]);
  const other: readonly (readonly number[])[] = [0, 3, 6].flatMap((axis) => [
    rates[axis]!,
    rates[axis + 2]!,
  ]);
  const together: number = Math.sqrt(3);
  const [least, most] = dotRange(
    own,
    together * axesErrors[0],
    other,
    together * axesErrors[order],
  );
  const controls: readonly number[] = dotControls(own, other);
  return {
    least: least / 2,
    most: most / 2,
    first: controls[0]! / 2,
    last: controls.at(-1)! / 2,
  };
}
