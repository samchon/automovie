import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";

import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";

type Share = IAutoMovieModelDeclaration.IExpression<never>;

/**
 * The leaves of a door side by side, each of which slides to its own side until the
 * door is clear.
 *
 * Leaves that go to one side stand one behind the other, so that the farther ones
 * overtake the nearer ones.
 */
export function elevatorLeaves(
  leaves: readonly AutoMovieArchetypeElevator.ILeaf[] = CENTRE,
): readonly IElevatorLeaf[] {
  let edge: Share = -0.5;
  const spans = leaves.map(({ width, to }) => {
    const from: Share = edge;
    edge = sum<never>(from, width);
    return { from, width, to };
  });
  // Number the public leaves from each jamb towards the opening.
  const layers = new Map<(typeof spans)[number], number>();
  for (const to of ["left", "right"] as const) {
    const side = spans.filter((span) => span.to === to);
    if (to === "left") side.reverse();
    for (const [layer, span] of side.entries()) layers.set(span, layer);
  }
  return spans.map((span): IElevatorLeaf => {
    const { from, width, to } = span;
    const layer: number = layers.get(span)!;
    return {
      id: layer === 0 ? `${to}Door` : `${to}Door${layer + 1}`,
      from,
      width,
      travel: to === "left" ? difference<never>(0.5, from) : sum<never>(sum<never>(from, width), 0.5),
      sign: to === "left" ? 1 : -1,
      layer,
    };
  });
}

/** One leaf in a door of a lift. Its places and its way are shares of the door's clear width. */
interface IElevatorLeaf {
  readonly id: AutoMovieArchetypeElevator.Leaf;

  /** Where its `-X` edge stands from the door's middle, and how wide it is. */
  readonly from: Share;
  readonly width: number;

  /** How far it slides to clear the door. */
  readonly travel: Share;

  /** The side to which it slides, along `X`. */
  readonly sign: 1 | -1;

  /** In how many layers it stands behind the leaf that is nearest its side. */
  readonly layer: number;
}

/** A pair that opens from the middle. */
const CENTRE: readonly AutoMovieArchetypeElevator.ILeaf[] = [
  { width: 0.5, to: "right" },
  { width: 0.5, to: "left" },
];
