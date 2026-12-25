import type { AutoMovieArchetypeCart } from "../../../models/vehicles/land/AutoMovieArchetypeCart";

type Point = { readonly x: number; readonly y: number; readonly z: number };

/** Authored points of a horse 1.6 m high at the withers, which stands with them over its origin. */
const POINTS = {
  withers: { x: 0, y: 1.6, z: 0 },
  buttock: { x: 0, y: 1.05, z: -1.72 },
  leftTug: { x: 0.24, y: 1.12, z: -0.45 },
  leftTerret: { x: 0.08, y: 1.54, z: -0.45 },
  leftDraft: { x: 0.2, y: 1.016, z: 0.05 },
} as const satisfies Record<string, Point>;

/**
 * An animal before a cart, stated by its points alone.
 *
 * @param change The coordinates that differ from the authored ones.
 * @param withersHeight Its height, which its withers stand at.
 */
export function cartAnimal(
  change: Partial<Record<keyof typeof POINTS, Partial<Point>>> = {},
  withersHeight: number = POINTS.withers.y,
): AutoMovieArchetypeCart.IAnimal {
  return {
    affordances: (Object.keys(POINTS) as (keyof typeof POINTS)[]).map((id) => ({
      id,
      frame: {
        translation: {
          ...POINTS[id],
          ...(id === "withers" ? { y: withersHeight } : {}),
          ...change[id],
        },
      },
    })),
    dimensions: { withersHeight },
  };
}
