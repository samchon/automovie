import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelDrawingFinish,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypeHandgun.Dimension;
type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>;
type Body = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawingFinish.IBody, Dimension>;

/** How high the sights stand over the slide, metres. A design choice, as are the forms below. */
const SIGHT = 0.0035;
const SIGHT_HALF = sum<Dimension>(scaled<Dimension>(0.5, SIGHT), 0.00025);
const SHOULDER = difference<Dimension>(scaled<never>(-1, SIGHT), 0.003);

/** Seven upright grooves by which the slide is drawn back: metres from its rear end, and how deep. */
const GROOVES = Array.from({ length: 7 }, (_, k) =>
  sum<Dimension>(0.006, scaled<Dimension>(0.005, k)),
).flatMap((
  start,
) => [
  [start, 0],
  [sum(start, 0.0006), 0.0006],
  [sum(start, 0.0024), 0.0006],
  [sum(start, 0.003), 0],
] as const);

/** Sections from the rear end to the front one, each drawn as deep as the grooves are there. */
const grooved = (
  section: (depth: number) => IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish.ISection, Dimension>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish.IDrawn, Dimension> => ({
  type: "drawn",
  axis: "z",
  stations: [
    { at: 0, section: section(0) },
    ...GROOVES.map(([at, depth]) => ({ at: [0, at] as const, section: section(depth) })),
    { at: 1, section: section(0) },
  ],
});

/** A notched blade behind and a post in front, whose tops are the slide's highest line. */
const NOTCH: IAutoMovieModelDrawingFinish.ISection = {
  type: "polygon",
  points: [
    [-1, -1],
    [1, -1],
    [0.9, 1],
    [0.25, 1],
    [0.25, 0],
    [-0.25, 0],
    [-0.25, 1],
    [-0.9, 1],
  ],
};
const POST: IAutoMovieModelDrawingFinish.ISection = { type: "rectangle" };

/**
 * The slide of a self-loading pistol: a roof with cut edges, the wall beside the barrel, the
 * grooves on both of its sides and the two sights at their radius.
 */
export function drawPistolSlide(
  { slide, barrel, bore }: AutoMovieArchetypeHandgun.IBuild,
): readonly Drawing[] {
  /** The barrel's top over the middle of the slide's height. */
  const roof = sum<Dimension>(difference<Dimension>(scaled<Dimension>(0.5, slide.height), bore), barrel);
  const sight = (
    section: IAutoMovieModelDrawingFinish.ISection,
    half: number,
    at: Bind,
  ): Body => ({
    form: { type: "drawn", axis: "z", stations: [{ at: 0, section }, { at: 1 }] },
    // Its foot is sunk half a millimetre into the roof.
    size: { x: [0, half], y: [0, SIGHT_HALF], z: [0, 0.0015] },
    at: { y: [1, scaled(-1, SIGHT_HALF)], z: [-1, at] },
  });
  return [
    {
      part: "slide",
      form: {
        type: "finish",
        bodies: [
          {
            form: grooved((depth) => ({
              type: "polygon",
              points: [
                [
                  [-1, depth],
                  [0, roof],
                ],
                [
                  [0, barrel],
                  [0, roof],
                ],
                [[0, barrel], -1],
                [[1, scaled<Dimension>(-1, depth)], -1],
                [
                  [1, scaled<Dimension>(-1, depth)],
                  [1, SHOULDER],
                ],
                [
                  [1, -0.003],
                  [1, -SIGHT],
                ],
                [
                  [-1, 0.003],
                  [1, -SIGHT],
                ],
                [
                  [-1, depth],
                  [1, SHOULDER],
                ],
              ],
            })),
          },
          sight(NOTCH, 0.008, slide.sight),
          sight(
            POST,
            0.0018,
            sum<Dimension>(slide.sight, { dimension: "sightRadius" }),
          ),
        ],
      },
    },
    {
      part: "slide-rear",
      form: {
        type: "finish",
        bodies: [
          {
            form: grooved((depth) => ({
              type: "rectangle",
              half: [[1, scaled<Dimension>(-1, depth)], 1],
            })),
          },
        ],
      },
    },
  ];
}

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
