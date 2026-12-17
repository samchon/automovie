import type {
  IAutoMovieGarmentNotch,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentSpan,
} from "@automovie/interface";

import { listGarmentDistances } from "./listGarmentDistances";

/**
 * Copy each notch of a seam's first side to the second side at the same
 * distance from the seam's start.
 *
 * FreeSewing 8a8de5a271 (MIT), `designs/simon/src/sleeve.mjs`: the sleeve's
 * front notch lies on the cap as far as the armhole's pitch lies along the
 * armhole.
 */
export function markGarmentSeam(
  panels: readonly IAutoMovieGarmentPanel[],
  seam: IAutoMovieGarmentSeam,
): IAutoMovieGarmentPanel[] {
  const edgeOf = ({ panel, edge }: IAutoMovieGarmentSpan) =>
    panels.find(({ id }) => id === panel)!.edges.find(({ id }) => id === edge)!;
  const lengthOf = (span: IAutoMovieGarmentSpan): number =>
    listGarmentDistances(edgeOf(span).points).at(-1)!;
  const marks: { id: string; distance: number }[] = [];
  let start: number = 0;
  for (const span of seam.a) {
    const length: number = lengthOf(span);
    for (const { id, at } of edgeOf(span).notches ?? [])
      if (at >= Math.min(span.from, span.to) && at <= Math.max(span.from, span.to))
        marks.push({ id, distance: start + Math.abs(at - span.from) * length });
    start += Math.abs(span.to - span.from) * length;
  }
  const added: (IAutoMovieGarmentSpan & { notches: IAutoMovieGarmentNotch[] })[] = [];
  start = 0;
  for (const span of seam.b) {
    const length: number = lengthOf(span);
    const end: number = start + Math.abs(span.to - span.from) * length;
    added.push({
      ...span,
      notches: marks.flatMap(({ id, distance }) =>
        (distance > start || start === 0) && distance <= end
          ? [{ id, at: span.from + Math.sign(span.to - span.from) * (distance - start) / length }]
          : []),
    });
    start = end;
  }
  return panels.map((panel) => ({
    ...panel,
    edges: panel.edges.map((edge) => {
      const notches: IAutoMovieGarmentNotch[] = added.flatMap((one) =>
        one.panel === panel.id && one.edge === edge.id ? one.notches : []);
      return notches.length
        ? {
            ...edge,
            notches: [...(edge.notches ?? []), ...notches].sort((a, b) => a.at - b.at),
          }
        : edge;
    }),
  }));
}
