import type { AutoMovieArchetypeElevator } from "../../../templates/architecture/AutoMovieArchetypeElevator";
import type { IElevatorLeafSpec } from "./IElevatorLeafSpec";

const CENTRE_LEAVES: readonly AutoMovieArchetypeElevator.ILeaf[] = [
  { width: 0.5, to: "right" },
  { width: 0.5, to: "left" },
];

/** Order and layer door leaves from each jamb toward the opening, with overtaking leaves behind. */
export function layoutElevatorLeaves(
  leaves: readonly AutoMovieArchetypeElevator.ILeaf[] = CENTRE_LEAVES,
): readonly IElevatorLeafSpec[] {
  let edge = -0.5;
  const spans = leaves.map(({ width, to }) => {
    const from = edge;
    edge += width;
    return { from, width, to };
  });
  const layers = new Map<(typeof spans)[number], number>();
  for (const to of ["left", "right"] as const) {
    const side = spans.filter((span) => span.to === to);
    if (to === "left") side.reverse();
    for (const [layer, span] of side.entries()) layers.set(span, layer);
  }
  return spans.map((span): IElevatorLeafSpec => {
    const { from, width, to } = span;
    const layer = layers.get(span)!;
    return {
      id: (layer === 0 ? `${to}Door` : `${to}Door${layer + 1}`) as AutoMovieArchetypeElevator.Leaf,
      from,
      width,
      travel: to === "left" ? 0.5 - from : from + width + 0.5,
      sign: to === "left" ? 1 : -1,
      layer,
    };
  });
}
