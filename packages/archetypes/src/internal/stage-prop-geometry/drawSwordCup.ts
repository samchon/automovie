import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";

type Dimension = AutoMovieArchetypeSword.Dimension;

/** The bowl from its rim to its top, in shares of its radius and depth. */
const BOWL: readonly (readonly [radius: number, height: number])[] = [
  [0.99, 0.12],
  [0.96, 0.32],
  [0.9, 0.52],
  [0.81, 0.7],
  [0.69, 0.84],
  [0.52, 0.94],
  [0.3, 1],
];

/** A bowl over the hand with a rolled rim. */
export function drawSwordCup(
  { cupDepth, guard, guardForm, guardHeight }: Readonly<AutoMovieArchetypeSword.IShape>,
): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[] {
  if (guardForm !== "cup") return [];
  const radius: number = 0.5 * guard;
  /** How far the roll stands out from the wall. */
  const roll: number = 0.6 * guardHeight;
  const wall = (thick: number) => ([out, up]: readonly [number, number]) => ({
    x: out * radius - thick,
    y: (up - 1) * cupDepth - thick * up,
  });
  return [
    {
      part: "guard",
      form: Sketch.revolve<Dimension>([
        { x: 0, y: -guardHeight },
        ...[...BOWL].reverse().map(wall(guardHeight)),
        { x: radius - guardHeight, y: 2 * roll - cupDepth },
        { x: radius - guardHeight - roll, y: roll - cupDepth },
        { x: radius - guardHeight, y: -cupDepth },
        { x: radius, y: -cupDepth },
        { x: radius + roll, y: roll - cupDepth },
        { x: radius, y: 2 * roll - cupDepth },
        ...BOWL.map(wall(0)),
        { x: 0, y: 0 },
      ]),
    },
  ];
}
