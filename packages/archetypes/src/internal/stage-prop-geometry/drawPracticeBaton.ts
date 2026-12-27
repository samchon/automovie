import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypePracticeBaton } from "../../models/weapons/AutoMovieArchetypePracticeBaton";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypePracticeBaton.Dimension;

/** How many rings are moulded round the grip. */
const RINGS: number = 12;

/** One ring from its groove over its crest, as shares of the radius and of the pitch. */
const RING = [
  [0.88, 0.04],
  [0.88, 0.24],
  [0.97, 0.36],
  [0.97, 0.88],
] as const;

/** A moulded baton with a rounded butt and tip and rings under the hand that holds it. */
export function drawPracticeBaton(): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[] {
  const diameter = quantity<Dimension>("diameter");
  const length = quantity<Dimension>("length");
  const grip = quantity<Dimension>("gripLength");
  // The rings take the middle eight tenths of the hand's place.
  const foot = sum(
    sum(quantity<Dimension>("hold"), scaled(-0.4, grip)),
    scaled(-0.5, length),
  );
  const end = (side: 1 | -1) => ([[0, 0], [0.5, 0.07], [0.8, 0.2], [0.95, 0.35], [1, 0.5]] as const)
    .map(([radius, rise]) => ({
      x: scaled(0.5 * radius, diameter),
      y: sum(scaled(0.5 * side, length), scaled(-0.5 * side * rise, diameter)),
    }));
  return [{
    part: "shaft",
    form: Sketch.revolve<Dimension>([
      ...end(-1),
      { x: scaled(0.5, diameter), y: foot },
      ...Array.from({ length: RINGS }, (_, ring) => RING.map((
        [radius, height],
      ) => ({
        x: scaled(0.5 * radius, diameter),
        y: sum(foot, scaled((0.8 * (ring + height)) / RINGS, grip)),
      }))).flat(),
      { x: scaled(0.5, diameter), y: sum(foot, scaled(0.8, grip)) },
      ...end(1).reverse(),
    ]),
  }];
}
