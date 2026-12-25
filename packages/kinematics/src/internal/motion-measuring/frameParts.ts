import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/**
 * A frame and every frame inside it, the inner ones first.
 *
 * Shared acyclic subgraphs are traversed normally, while self- or mutually-cyclic
 * in-memory references stop at the back-edge without overflowing the call stack.
 */
export function frameParts(
  frame: IAutoMovieResolvedFrame,
): readonly IAutoMovieResolvedFrame[] {
  const out: IAutoMovieResolvedFrame[] = [];
  const active: Set<IAutoMovieResolvedFrame> = new Set();
  const visit = (node: IAutoMovieResolvedFrame): void => {
    if (active.has(node)) return;
    if (node.type === "derived") {
      active.add(node);
      for (let i: number = 0; i < node.of.length; ++i)
        visit(node.of[i]!);
      active.delete(node);
    }
    out.push(node);
  };
  visit(frame);
  return out;
}
