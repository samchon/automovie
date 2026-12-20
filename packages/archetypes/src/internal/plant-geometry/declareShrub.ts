import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";
import { SHRUB_PROPORTIONS } from "./SHRUB_PROPORTIONS";

type Dimension = AutoMovieArchetypeShrub.Dimension;
type Expr =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const scale = (factor: number, right: Expr): Expr => ({
  operator: "*",
  left: factor,
  right,
});

/**
 * Three stems, each with a third of the crown's ellipsoid, under one unbroken
 * skin over the thirds.
 */
export function declareShrub(
  draw: IAutoMovieModelDraw<Dimension>,
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
): IAutoMovieModelDeclaration<AutoMovieArchetypeShrub.Affordance, Dimension> {
  const { crownBase, stemFoot, stemHeart, stemRadius } = SHRUB_PROPORTIONS;
  const color: string = "#2f5a2a";
  const height: Expr = { dimension: "height" };
  const width: Expr = { dimension: "width" };
  const middle: Expr = scale(0.5 * (crownBase + 1), height);
  const across: Expr = scale(0.5, width);
  const half: Expr = scale(0.5 * (1 - crownBase), height);
  const thickness: Expr = scale(stemRadius, width);
  const root: Expr = scale(0.5 * stemFoot, width);
  const heart: Expr = scale(0.5 * stemHeart, width);
  const thirds = [0, 1, 2].map((k) => ({
    stem: `stem-${k}`,
    third: `third-${k}`,
  }));
  return {
    type: "model",
    location,
    id: id ?? "shrub",
    name: "shrub",
    draw,
    parts: [
      {
        id: "third",
        color,
        opacity: 0,
        shape: {
          type: "ellipsoid",
          radii: { x: across, y: half, z: across },
          latitudes: 6,
          longitudes: 6,
          arc: { from: 30, to: 150 },
        },
      },
      {
        id: "stem",
        color: "#6b5a3e",
        shape: {
          type: "strut",
          radius: thickness,
          from: { part: null, reach: { z: root } },
          to: { part: null, reach: { y: middle, z: heart } },
        },
      },
      {
        id: "crown",
        color,
        shape: {
          type: "skin",
          tubes: [
            {
              type: "cover",
              parts: thirds.map(({ third }) => third),
              bones: thirds.map(({ stem }) => stem),
            },
          ],
        },
      },
    ],
    // Three stems a third of a turn apart, the first at 60 degrees.
    repeats: [
      {
        parts: ["third", "stem"],
        at: { part: null, turn: { y: 60 } },
        course: { type: "circle" },
        count: 3,
        joints: [
          {
            id: "stem",
            kind: "hinge",
            at: {
              part: "stem",
              align: { y: "min" },
              axes: "model",
              facing: { out: { x: 1, y: 0, z: 0 }, along: "y" },
            },
            carries: ["stem", "third"],
            rides: null,
            travel: 90,
            reverse: 90,
          },
        ],
      },
    ],
    connections: [
      {
        parent: { part: null, reach: { y: middle } },
        child: { part: "third" },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
