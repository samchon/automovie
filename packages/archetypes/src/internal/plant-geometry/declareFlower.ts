import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeFlower } from "../../models/nature/AutoMovieArchetypeFlower";
import { FLOWER_PROPORTIONS } from "./FLOWER_PROPORTIONS";

type Dimension = AutoMovieArchetypeFlower.Dimension;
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
 * An upright stem to a bloom of rays under a disc, tilted 45 degrees toward
 * `+Z` with its top edge at `height`, and kite-shaped leaves round the stem's
 * foot.
 */
export function declareFlower(
  draw: IAutoMovieModelDraw<Dimension>,
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
): IAutoMovieModelDeclaration<AutoMovieArchetypeFlower.Affordance, Dimension> {
  const {
    leaves,
    disc,
    discThickness,
    rayThickness,
    stemRadius,
    leafThickness,
    leafWidth,
    leafWidest,
    leafRise,
  } = FLOWER_PROPORTIONS;
  const height: Expr = { dimension: "height" };
  const bloom: Expr = { dimension: "bloom" };
  const leaf: Expr = { dimension: "leaf" };
  const half: Expr = scale(0.5 * leafWidth, leaf);
  const mirrored: Expr = scale(-0.5 * leafWidth, leaf);
  const widest: Expr = scale(leafWidest, leaf);
  const radius: Expr = scale(0.5, bloom);
  const centre: Expr = scale(0.5 * disc, bloom);
  const stem: Expr = {
    operator: "-",
    left: height,
    right: scale(0.5 * Math.SQRT1_2, bloom),
  };
  return {
    type: "model",
    location,
    id: id ?? "flower",
    name: "flower",
    draw,
    parts: [
      {
        id: "stem",
        color: "#4f7a35",
        shape: {
          type: "cylinder",
          radius: stemRadius,
          height: stem,
        },
      },
      {
        id: "rays",
        color: "#f4f2ea",
        shape: { type: "cylinder", radius, height: rayThickness },
      },
      {
        id: "disc",
        color: "#e3b318",
        shape: {
          type: "cylinder",
          radius: centre,
          height: discThickness,
        },
      },
      {
        id: "leaf",
        color: "#4f7a35",
        shape: {
          type: "extrusion",
          outer: [
            { x: 0, y: stemRadius },
            { x: half, y: widest },
            { x: 0, y: leaf },
            { x: mirrored, y: widest },
          ],
          depth: leafThickness,
        },
      },
    ],
    repeats: [{ parts: ["leaf"], course: { type: "circle" }, count: leaves }],
    connections: [
      { parent: { part: null }, child: { part: "stem", align: { y: "min" } } },
      {
        parent: {
          part: "stem",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 1 } },
        },
        child: { part: "rays", align: { y: "min" } },
      },
      {
        parent: { part: "rays", align: { y: "max" } },
        child: { part: "disc", align: { y: "min" } },
      },
      {
        parent: { part: null },
        child: { part: "leaf", align: { z: "max" }, turn: { x: leafRise - 90 } },
      },
    ],
    joints: [
      {
        id: "stem",
        kind: "hinge",
        at: {
          part: "stem",
          align: { y: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        carries: ["stem", "rays", "disc"],
        rides: null,
        travel: 90,
        reverse: 90,
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
}
