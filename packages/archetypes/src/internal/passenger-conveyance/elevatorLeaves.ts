import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";

/** One leaf in a door of a lift. Its places and its way are shares of the door's clear width. */
interface IElevatorLeaf {
  readonly id: AutoMovieArchetypeElevator.Leaf;

  /** Where its `-X` edge stands from the door's middle, and how wide it is. */
  readonly from: number;
  readonly width: number;

  /** How far it slides to clear the door. */
  readonly travel: number;

  /** The side to which it slides, along `X`. */
  readonly sign: 1 | -1;

  /** In how many layers it stands behind the leaf that is nearest its side. */
  readonly layer: number;
}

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
  let edge: number = -0.5;
  const spans = leaves.map(({ width, to }) => {
    const from: number = edge;
    edge += width;
    return { from, width, to };
  });
  return spans.map((span): IElevatorLeaf => {
    const { from, width, to } = span;
    const same = spans.filter((other) => other.to === to);
    const place: number = same.indexOf(span);
    const layer: number = to === "left" ? same.length - 1 - place : place;
    return {
      id: layer === 0 ? `${to}Door` : `${to}Door${layer + 1}`,
      from,
      width,
      travel: to === "left" ? 0.5 - from : from + width + 0.5,
      sign: to === "left" ? 1 : -1,
      layer,
    };
  });
}

/** A pair that opens from the middle. */
const CENTRE: readonly AutoMovieArchetypeElevator.ILeaf[] = [
  { width: 0.5, to: "right" },
  { width: 0.5, to: "left" },
];
