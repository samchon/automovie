import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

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
  const radius = scaled<Dimension>(0.5, guard);
  const inside = difference<Dimension>(radius, guardHeight);
  /** How far the roll stands out from the wall. */
  const roll = scaled<Dimension>(0.6, guardHeight);
  const lip = difference<Dimension>(roll, cupDepth);
  const shoulder = sum<Dimension>(lip, roll);
  const wall = (thick: number) => ([out, up]: readonly [number, number]) => ({
    x: difference<Dimension>(scaled<Dimension>(out, radius), thick),
    y: difference<Dimension>(scaled<Dimension>(difference<Dimension>(up, 1), cupDepth), scaled<Dimension>(up, thick)),
  });
  return [
    {
      part: "guard",
      form: AutoMovieArchetypeSketch.revolve<Dimension>([
        { x: 0, y: scaled<Dimension>(-1, guardHeight) },
        ...[...BOWL].reverse().map(wall(guardHeight)),
        { x: inside, y: shoulder },
        { x: difference<Dimension>(inside, roll), y: lip },
        { x: inside, y: scaled<Dimension>(-1, cupDepth) },
        { x: radius, y: scaled<Dimension>(-1, cupDepth) },
        { x: sum<Dimension>(radius, roll), y: lip },
        { x: radius, y: shoulder },
        ...BOWL.map(wall(0)),
        { x: 0, y: 0 },
      ]),
    },
  ];
}
