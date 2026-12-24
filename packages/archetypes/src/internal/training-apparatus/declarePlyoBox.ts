import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypePlyoBox } from "../../models/gym/AutoMovieArchetypePlyoBox";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { TRAINING_COLORS } from "./TRAINING_COLORS";

/** A closed box of wooden boards on the floor, stepped or jumped onto. */
export function declarePlyoBox(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypePlyoBox.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypePlyoBox.Affordance, Dimension> {
  const colors = { ...TRAINING_COLORS.plyoBox, ...params.colors };
  const height = quantity<Dimension>("height");
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const board = quantity<Dimension>("board");
  const inside = (outer: Length) => difference(outer, scaled(2, board));
  const ring = (
    x: Length, y: Length,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelOutlinePoint, Dimension>[] =>
    ([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const).map(
      ([across, along]) => ({
        x: scaled(across, x),
        y: scaled(along, y),
      }),
    );
  const panels = [
    { id: "lid", end: "max" },
    { id: "bottom", end: "min" },
  ] as const;

  return {
    type: "model", location: params.location, id: params.id ?? "plyoBox",
    name: "plyometric box",
    draw,
    parts: [
      {
        // The four sides, standing round the lid and the bottom.
        id: "box", color: colors.box,
        shape: {
          type: "extrusion",
          outer: ring(width, depth),
          holes: [ring(inside(width), inside(depth))],
          depth: height,
        },
      },
      ...panels.map(({ id }) => ({
        id, color: colors.box,
        shape: { type: "box" as const, width: inside(width), height: board, depth: inside(depth) },
      })),
    ],
    connections: [
      { parent: { part: null, turn: { x: -90 } }, child: { part: "box", align: { z: "min" } } },
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "lid", align: { y: "max" } },
      },
      { parent: { part: null }, child: { part: "bottom", align: { y: "min" } } },
    ],
    sites: touching([
      {
        id: "top",
        at: { part: "lid", align: { y: "max" } },
        width,
        depth,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "wood", rests: "wood" },
  };
}
type Dimension = AutoMovieArchetypePlyoBox.Dimension;

type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
