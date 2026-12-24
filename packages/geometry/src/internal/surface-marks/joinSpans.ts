import type { ISizedSpan } from "./ISizedSpan";
import type { ISpan } from "./ISpan";

/**
 * Give one box for all that lie within an edge of it, so that a solid that rests counts once. Each box is
 * an edge larger on every side, so it covers those that it stands for.
 */
export function joinSpans(
  boxes: readonly { readonly span: ISpan; readonly size: number }[],
): readonly ISizedSpan[] {
  const kept: { readonly span: ISpan; readonly size: number }[] = [];
  for (const box of boxes) {
    if (!(box.size > 0)) continue;
    const known: boolean = kept.some(
      ({ span, size }) =>
        size === box.size &&
        [0, 1, 2].every(
          (axis) =>
            Math.abs(span.least[axis]! - box.span.least[axis]!) <= size &&
            Math.abs(span.most[axis]! - box.span.most[axis]!) <= size,
        ),
    );
    if (!known) kept.push(box);
  }
  return kept.map(({ span, size }) => ({
    least: span.least.map((value) => value - size),
    most: span.most.map((value) => value + size),
    size,
  }));
}
