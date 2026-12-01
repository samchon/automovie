import type { IHumanRetiming } from "./IHumanRetiming";

/*
 * A datum with a window in seconds, moved in time.
 */
export function retimeHumanSpan<Span extends { from: number; to: number }>(
  span: Span,
  { offset, scale }: IHumanRetiming,
): Span {
  return {
    ...span,
    from: offset + scale * span.from,
    to: offset + scale * span.to,
  };
}
