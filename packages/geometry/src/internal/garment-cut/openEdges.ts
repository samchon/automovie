import type {
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentSpan,
} from "@automovie/interface";

/**
 * Leave each stretch of an edge open that nothing is sewn to and that no opening names.
 *
 * @param sewn The stretches that the seams and the overlays sew.
 * @param lost Stretches of seams and overlays that were left out, whose names the open
 *   stretches bear. Any other bears the name of its edge, as `piece.edge`.
 * @returns The pieces, and the edges that are open although nothing on them was left out.
 */
export function openEdges(
  pieces: readonly IAutoMovieGarmentPanel[],
  sewn: readonly IAutoMovieGarmentSpan[],
  lost: readonly { readonly span: IAutoMovieGarmentSpan; readonly name: string }[],
): { panels: IAutoMovieGarmentPanel[]; opened: string[] } {
  const opened: string[] = [];
  const panels: IAutoMovieGarmentPanel[] = pieces.map((piece) => {
    const free = (edge: IAutoMovieGarmentEdge): IAutoMovieGarmentEdge => {
      if (edge.opening !== undefined) return edge;
      const on = (span: IAutoMovieGarmentSpan): boolean =>
        span.panel === piece.id && span.edge === edge.id;
      const held: [number, number][] = [...sewn.filter(on), ...(edge.loose ?? [])]
        .map(({ from, to }): [number, number] => [Math.min(from, to), Math.max(from, to)])
        .sort((a, b) => a[0] - b[0]);
      const gone = lost.filter(({ span }) => on(span)).map((
        { span: { from, to }, name },
      ) =>
        ({ from: Math.min(from, to), to: Math.max(from, to), name }));
      const own: string = `${piece.id}.${edge.id}`;
      const loose: IAutoMovieGarmentEdge.ILoose[] = [];
      let end: number = 0;
      for (const [start, stop] of [...held, [1, 1] as const]) {
        if (start > end) {
          const stops: number[] = [end, ...gone.flatMap(({ from, to }) => [from, to])
            .filter((at) => at > end && at < start).sort((a, b) => a - b), start];
          for (let i: number = 1; i < stops.length; ++i) {
            const [from, to] = [stops[i - 1]!, stops[i]!];
            if (from === to) continue;
            const name: string | undefined = gone.find((one) => one.from <= from && to <= one.to)?.name;
            loose.push({ from, to, opening: name || own });
            if (name === undefined && !opened.includes(own)) opened.push(own);
          }
        }
        end = Math.max(end, stop);
      }
      return loose.length
        ? { ...edge, loose: [...(edge.loose ?? []), ...loose] }
        : edge;
    };
    return {
      ...piece,
      edges: piece.edges.map(free),
      ...(piece.openings && {
        openings: piece.openings.map(({ id, lips: [a, b] }) => ({ id, lips: [free(a), free(b)] as const })),
      }),
    };
  });
  return { panels, opened };
}
