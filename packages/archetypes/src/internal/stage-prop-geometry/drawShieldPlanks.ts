import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";

type Dimension = AutoMovieArchetypeShield.Dimension;
type Length = IDetailForm.Length<Dimension>;

/** Where the board is cut from the hand's hole, 0, to its rim, 1, and the wood left there. */
const OUTSIDE: readonly (readonly [at: number, left: number])[] = [
  [0, 0.7],
  [0.012, 1],
  [0.1, 1],
  [0.188, 1],
  [0.2, 0.7],
  [0.212, 1],
  [0.35, 1],
  [0.488, 1],
  [0.5, 0.7],
  [0.512, 1],
  [0.65, 1],
  [0.758, 1],
  [0.77, 0.7],
  [0.782, 1],
  [0.86, 1],
  [0.92, 1],
  [0.96, 1],
  [0.985, 1],
  [0.996, 1],
  [0.9995, 1],
];

/** The same across the hole, from one of its sides to the other. */
const ACROSS: readonly number[] = [
  0, 0.03, 0.1, 0.2, 0.35, 0.5, 0.65, 0.8, 0.9, 0.97, 1,
];

/** A round wooden board of planks side by side, with the hand's hole through them. */
export function drawShieldPlanks(
  { acoustic, edge, hold, material }: Readonly<AutoMovieArchetypeShield.IForm>,
): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[] {
  if (hold === "strapped" || material === "foam" || acoustic === "metal")
    return [];
  const hole = quantity<Dimension>("holeRadius");
  const thickness = quantity<Dimension>("boardThickness");
  const half = scaled(0.5, quantity<Dimension>("diameter"));
  const rim: Length = edge === "bound"
    ? difference(half, quantity<Dimension>("binding"))
    : half;
  const square = (value: Length): Length => ({
    operator: "*",
    left: value,
    right: value,
  });
  /** Half the chord of a circle at a distance from its middle. */
  const chord = (radius: Length, from: Length): Length =>
    ({
      function: "sqrt",
      of: {
        operator: "max",
        left: 0,
        right: difference(square(radius), square(from)),
      },
    });
  /** The board's section where it runs from one place across the planks' run to another. */
  const section = (left: number, from: Length, to: Length) => {
    const deep = (side: number): Length => scaled(0.5 * side * left, thickness);
    return {
      type: "polygon" as const,
      points: [
        { x: deep(-1), y: from },
        { x: deep(1), y: from },
        { x: deep(1), y: to },
        { x: deep(-1), y: to },
      ],
    };
  };
  const spine = (from: Length, to: Length) =>
    ({
      points: [
        { x: from, y: 0, z: 0 },
        { x: to, y: 0, z: 0 },
      ],
      normal: { x: 0, y: 1, z: 0 },
    });
  const sides = [1, -1] as const;
  const wide = difference(rim, hole);
  return [{
    part: "board",
    form: Sketch.group<Dimension>([
      ...sides.map((side) => {
        const stations = OUTSIDE.map(([at, left]) => {
          const reach = chord(rim, sum(hole, scaled(at, wide)));
          return { at: side > 0 ? at : 1 - at, section: section(left, scaled(-1, reach), reach) };
        });
        // The last cut ends the sweep, a hair before the chord vanishes.
        const last = { ...stations.at(-1)!, at: side > 0 ? 1 : 0 };
        const cuts = [...stations.slice(0, -1), last];
        return {
          form: Sketch.sweep<Dimension>({
            spine: side > 0 ? spine(hole, rim) : spine(scaled(-1, rim), scaled(-1, hole)),
            stations: side > 0 ? cuts : cuts.reverse(),
          }),
        };
      }),
      ...sides.map((side) => ({
        form: Sketch.sweep<Dimension>({
          spine: spine(scaled(-1, hole), hole),
          stations: ACROSS.map((at) => {
            const place = scaled(2 * at - 1, hole);
            const [near, far] = [chord(hole, place), chord(rim, place)];
            const left: number = at === 0 || at === 1 ? 0.7 : 1;
            return {
              at,
              section: side > 0 ? section(left, near, far) : section(left, scaled(-1, far), scaled(-1, near)),
            };
          }),
        }),
      })),
    ]),
  }];
}
