import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeShrub.Dimension;
type Expr =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

/**
 * Stems round the root, each with its sector of the crown's ellipsoid, under one
 * unbroken skin over the sectors.
 */
export function declareShrub(
  draw: IAutoMovieModelDraw<Dimension>,
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  form: Readonly<AutoMovieArchetypeShrub.IForm>,
  colors: Readonly<Record<AutoMovieArchetypeShrub.Colored, string>>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeShrub.Affordance, Dimension> {
  const { stems, crownBase, stemFoot, stemHeart, stemRadius } = form;
  const color: string = colors.crown;
  const height: Expr = { dimension: "height" };
  const width: Expr = { dimension: "width" };
  const middle: Expr = scaled(0.5 * (crownBase + 1), height);
  const across: Expr = scaled(0.5, width);
  const half: Expr = scaled(0.5 * (1 - crownBase), height);
  const thickness: Expr = scaled(stemRadius, width);
  const root: Expr = scaled(0.5 * stemFoot, width);
  const heart: Expr = scaled(0.5 * stemHeart, width);
  // Half the turn that one stem's sector takes, degrees, about its bearing `+Z`.
  const share: number = 180 / stems;
  const order: number[] = Array.from({ length: stems }, (_, k) => k);
  return {
    type: "model",
    location,
    id: id ?? "shrub",
    name: "shrub",
    draw,
    parts: [
      {
        id: "sector",
        color,
        opacity: 0,
        shape: {
          type: "ellipsoid",
          radii: { x: across, y: half, z: across },
          latitudes: 6,
          longitudes: 6,
          ...(stems === 1 ? {} : { arc: { from: 90 - share, to: 90 + share } }),
        },
      },
      {
        id: "stem",
        color: colors.stem,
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
              parts: order.map((k) => `sector-${k}`),
              bones: order.map((k) => `stem-${k}`),
            },
          ],
        },
      },
    ],
    // The first stem stands half a step round from `+Z`.
    repeats: [
      {
        parts: ["sector", "stem"],
        at: { part: null, turn: { y: share } },
        course: { type: "circle" },
        count: stems,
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
            carries: ["stem", "sector"],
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
        child: { part: "sector" },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
