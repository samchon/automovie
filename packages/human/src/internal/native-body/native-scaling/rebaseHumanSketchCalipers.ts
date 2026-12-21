import type { IAutoMovieHumanNativeFields } from "@automovie/interface";

type Size = IAutoMovieHumanNativeFields.ISize;

/**
 * A new outline can move the reference caliper through a support point.
 * Carry overrides independently on each axis. A value equal to the old
 * reference is inherited, including when the other axis was edited.
 */
export function rebaseHumanSketchCalipers<Key extends string>(
  input: Record<Key, Size>,
  before: Record<Key, Size>,
  after: Record<Key, Size>,
  keys: readonly NoInfer<Key>[],
): Record<Key, Size> {
  const result = { ...input };
  for (const key of keys) {
    const { depth, breadth } = input[key];
    result[key] = {
      depth: depth === before[key].depth ? after[key].depth : depth,
      breadth: breadth === before[key].breadth ? after[key].breadth : breadth,
    };
  }
  return result;
}
