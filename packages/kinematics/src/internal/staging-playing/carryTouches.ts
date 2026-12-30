import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsTouchFinding } from "../../services/AutoMovieKinematicsTouchFinding";

/**
 * Hand the touches that have happened over to the next leg, in the numbers of its reading.
 *
 * What was found behind the end of a leg belongs to a movement that is not played, and so does the
 * second at which a pull would have parted two bodies there. The one from which on the way of two solid
 * bodies leads apart again was read from the way without their touch, so it stays with a touch at the begin.
 *
 * @param props.from The reading in which they were found.
 * @param props.to The new reading.
 * @param props.second The second at which the new leg begins.
 */
export function carryTouches(props: {
  readonly touches: readonly AutoMovieKinematicsTouchFinding.IFoundTouch[];
  readonly from: Pick<IAutoMovieResolvedStaging, "bodies">;
  readonly to: Pick<IAutoMovieResolvedStaging, "bodies">;
  readonly second: number;
}): readonly AutoMovieKinematicsTouchFinding.IFoundTouch[] {
  const { touches, from, to, second } = props;
  let numbers: ReadonlyMap<string, number> | undefined;
  const carry = (
    frame: IAutoMovieResolvedFrameFixed,
  ): IAutoMovieResolvedFrameFixed | null => {
    numbers ??= new Map(to.bodies.map(({ id }, body) => [id, body]));
    const body: number | undefined = numbers.get(from.bodies[frame.body]!.id);
    return body === undefined
      ? null
      : body === frame.body
        ? frame
        : { ...frame, body };
  };
  return touches.flatMap((
    touch,
  ): readonly AutoMovieKinematicsTouchFinding.IFoundTouch[] => {
    if (touch.second > second) return [];
    const a = carry(touch.a);
    if (a === null) return [];
    const b = carry(touch.b);
    if (b === null) return [];
    return [
      {
        ...touch,
        a,
        b,
        until: touch.until !== null && (touch.until <= second || (touch.outside !== undefined && touch.second === second))
          ? touch.until
          : null,
      },
    ];
  });
}
