import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelDrawingFinish,
} from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypeLongGun.Dimension;
type Body = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawingFinish.IBody, Dimension>;
type Outline = IAutoMovieModelDrawingFinish.IPolygon["points"];

/** A narrow post and a leaf with a notch, seen along the gun. Design choices. */
const POST: Outline = [
  [-1, 1],
  [-0.6, -1],
  [0.6, -1],
  [1, 1],
];
const LEAF: Outline = [
  [-1, 1],
  [-1, -1],
  [-0.25, -1],
  [-0.25, -0.7],
  [0.25, -0.7],
  [0.25, -1],
  [1, -1],
  [1, 1],
];

/** The barrel of a breech-loader with an eased mouth and its two sights, whose tops are the line of aim. */
export function drawGunSights(
  { barrelRadius }: AutoMovieArchetypeLongGun.IBuild,
): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[] {
  const aim = { dimension: "sightHeight" } as const;
  // The barrel's own Z points down. Each foot is sunk a millimetre into its round top.
  const sight = (
    points: Outline,
    half: number,
    end: number,
    at: number,
  ): Body => ({
    form: { type: "drawn", axis: "y", stations: [
      // Sections across Y go on from Z to X.
      { at: 0, section: { type: "polygon", points: points.map(([x, z]) => [z, x] as const) } }, { at: 1 },
    ] },
    size: { x: [0, half], y: [0, 0.004], z: [0, scaled<Dimension>(0.5, difference<Dimension>(aim, difference<Dimension>(barrelRadius, 0.001)))] },
    at: { y: [end, at], z: [0, scaled<Dimension>(-0.5, sum<Dimension>(aim, difference<Dimension>(barrelRadius, 0.001)))] },
  });
  return [
    {
      part: "barrel",
      form: {
        type: "finish",
        bodies: [
          {
            form: {
              type: "turned",
              wall: true,
              unit: "wall",
              meridian: [
                [0, 0],
                [1, 0],
                [1, [1, -0.5]],
                [0.7, 1],
                [0.3, 1],
                [0, [1, -0.4]],
                [0, 0],
              ],
            },
          },
          sight(POST, 0.0015, 1, -0.004),
          sight(LEAF, 0.006, -1, 0.004),
        ],
      },
    },
  ];
}
