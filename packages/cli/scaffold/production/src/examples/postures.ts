import type { AutoMovieMotionExpression } from "@automovie/motions";

/**
 * Weights of the face from 0 to 1 by their channel, such as `jawOpen`, and
 * degrees of joints, such as `head.flexion`. The rig of a person names both.
 */
export type IShown = AutoMovieMotionExpression.IShown;

/** The same weight of the left and the right side of the face. */
export function both(shown: IShown): IShown {
  return Object.fromEntries(
    Object.entries(shown).flatMap(([name, weight]) => [
      [`${name}Left`, weight],
      [`${name}Right`, weight],
    ]),
  );
}

/** The same channels and joints at 0, which is how a posture goes back. */
export function rest(shown: IShown): IShown {
  return Object.fromEntries(Object.keys(shown).map((name) => [name, 0]));
}

/** A posture that comes, stays and goes. */
export function passing(
  shown: IShown,
  [rise, hold, leave]: readonly [number, number, number],
): AutoMovieMotionExpression.IPlay["keys"] {
  return [
    { when: 0, shows: rest(shown) },
    { when: rise, shows: shown },
    { when: hold, shows: shown },
    { when: leave, shows: rest(shown) },
  ];
}
