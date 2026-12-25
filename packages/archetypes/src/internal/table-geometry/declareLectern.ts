import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelPoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeLectern } from "../../models/furniture/AutoMovieArchetypeLectern";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { LECTERN_COLORS } from "./LECTERN_COLORS";

/**
 * A hollow cabinet whose top slopes down toward the speaker on `+Z`, and the
 * reading surface that lies on it with its rear edge at the lectern's height.
 */
export function declareLectern(
  params: AutoMovieArchetypeLectern.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLectern.Affordance, Dimension> {
  const colors = { ...LECTERN_COLORS, ...params.colors };
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const run = quantity<Dimension>("run");
  const back: Value = difference(
    quantity<Dimension>("height"),
    quantity<Dimension>("seat"),
  );
  const front: Value = difference(back, quantity<Dimension>("rise"));
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "lectern",
    name: "lectern",
    draw,
    parts: [
      {
        id: "cabinet",
        shape: {
          type: "convex",
          points: [0.5, -0.5].flatMap((side): Point[] => {
            const x: Value = scaled(side, width);
            return [
              { x, y: 0, z: scaled(0.5, run) },
              { x, y: 0, z: scaled(-0.5, run) },
              { x, y: front, z: scaled(0.5, run) },
              { x, y: back, z: scaled(-0.5, run) },
            ];
          }),
        },
        hollow: quantity<Dimension>("panel"),
        color: colors.cabinet,
      },
      {
        id: "surface",
        shape: { type: "box", width, height: quantity<Dimension>("slab"), depth },
        color: colors.surface,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "cabinet", align: { y: "min" } },
      },
      {
        // The surface lies on the slope from the cabinet's upper rear edge down.
        parent: {
          part: "cabinet",
          align: { y: "max", z: "min" },
          turn: { x: quantity<Dimension>("slope") },
        },
        child: { part: "surface", align: { y: "min", z: "min" } },
      },
    ],
    sites: touching([
      {
        id: "top",
        at: { part: "surface", align: { y: "max" } },
        width,
        depth,
      },
      {
        id: "face",
        at: { part: "surface", align: { y: "max", z: "max" } },
        length: width,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "wood" },
  };
}
type Dimension = AutoMovieArchetypeLectern.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Point = IAutoMovieModelDeclaration.IBind<IAutoMovieModelPoint, Dimension>;
