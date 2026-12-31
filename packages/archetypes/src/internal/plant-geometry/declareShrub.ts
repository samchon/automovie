import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";
import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import { scaled } from "../authored-measures/scaled";

/**
 * Stems round the root, each with its sector of the crown's ellipsoid, under one
 * unbroken skin over the sectors.
 */
export function declareShrub(
  draw: IAutoMovieModelDraw<Dimension>,
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  form: Readonly<AutoMovieArchetypeShrub.IForm>,
  colors: Readonly<Record<AutoMovieArchetypeShrub.Colored, string>>,
  detail?: AutoMovieArchetypeDetail.TMode,
): IAutoMovieModelDeclaration<AutoMovieArchetypeShrub.Affordance, Dimension> {
  const { stems, crownBase, stemFoot, stemHeart, stemRadius } = form;
  const color: string = colors.crown;
  const height: Expr = { dimension: "height" };
  const width: Expr = { dimension: "width" };
  const middle: Expr = scaled(0.5, sum(scaled(crownBase, height), height));
  const across: Expr = scaled(0.5, width);
  const half: Expr = scaled(0.5, difference(height, scaled(crownBase, height)));
  const thickness: Expr = scaled(stemRadius, width);
  const root: Expr = scaled(stemFoot, across);
  const heart: Expr = scaled(stemHeart, across);
  // Half the turn that one stem's sector takes, degrees, about its bearing `+Z`.
  const share: Expr = { operator: "/", left: 180, right: stems };
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeShrub.Affordance, Dimension> = {
    type: "model",
    location,
    id: id ?? "shrub",
    name: "shrub",
    draw: {
      ...draw,
      laws: {
        ...draw.laws,
        stemRise: middle,
        stemRun: difference<Dimension>(heart, root),
        stemLength: { type: "distance", offsets: ["stemRun", "stemRise"] },
      },
    },
    parts: [],
    groups: [{
      index: "stem",
      count: { name: "stems", value: stems, least: 1, reason: "A stem carries the crown." },
      atFirst: {
        parts: [
          {
            id: "sector",
            roughness: 0.8,
            color,
            opacity: 0,
            shape: {
              type: "ellipsoid",
              radii: { x: across, y: half, z: across },
              ...(stems === 1 ? {} : { arc: { from: difference(90, share), to: sum(90, share) } }),
            },
          },
          {
            id: "stem",
            roughness: 0.8,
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
            roughness: 0.8,
            color,
            shape: {
              type: "skin",
              tubes: [
                {
                  type: "cover",
                  parts: [],
                  bones: [],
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
            count: { dimension: "{stem.count}" },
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
      },
      each: {
        skinCovers: {
          crown: { 0: { parts: ["sector-{stem}"], bones: ["stem-{stem}"] } },
        },
      },
    }],
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
  if (detail !== "high") return model;
  // The stem's own Y follows the sloping strut from the foot to the crown.
  const length: Expr = { dimension: "stemLength" };
  // Estimated root flare and taper, in shares of the stem radius.
  const ring = (at: number, radius: number): AutoMovieArchetypeSketch.ISection<Dimension> =>
    AutoMovieArchetypeSketch.section(scaled(at, length), [
      { point: [scaled(radius, thickness), 0] },
      { point: [0, scaled(radius, thickness)] },
      { point: [scaled(scaled<never>(-1, radius), thickness), 0] },
      { point: [0, scaled(scaled<never>(-1, radius), thickness)] },
    ]);
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: [
      {
        part: "stem",
        form: AutoMovieArchetypeSketch.loft([
          ring(-0.5, 1.35),
          ring(-0.42, 1),
          ring(-0.2, 0.85),
          ring(0.5, 0.45),
        ]),
      },
    ],
  });
}
type Dimension = AutoMovieArchetypeShrub.Dimension;

type Expr = IAutoMovieModelDeclaration.IExpression<Dimension>;
