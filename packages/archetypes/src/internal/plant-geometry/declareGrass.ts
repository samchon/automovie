import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";
import { GRASS_PROPORTIONS } from "./GRASS_PROPORTIONS";

type Dimension = AutoMovieArchetypeGrass.Dimension;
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
 * Leaf blades that lean out from the crown's edge and narrow to their tips, and
 * flowering culms that fan from inside the crown to the clump's height and
 * width, each topped by its raceme.
 */
export function declareGrass(
  draw: IAutoMovieModelDraw<Dimension>,
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
): IAutoMovieModelDeclaration<AutoMovieArchetypeGrass.Affordance, Dimension> {
  const {
    blades,
    bladeLean,
    bladeThickness,
    culms,
    culmBearing,
    culmRadius: radius,
    crown: share,
    raceme,
  } = GRASS_PROPORTIONS;
  const height: Expr = { dimension: "height" };
  const width: Expr = { dimension: "width" };
  const blade: Expr = { dimension: "blade" };
  const bladeWidth: Expr = { dimension: "bladeWidth" };
  const crown: Expr = scale(0.5 * share, width);
  const footFactor: number = 0.25 * share;
  const foot: Expr = scale(footFactor, width);
  const half: Expr = scale(0.5, bladeWidth);
  const mirrored: Expr = scale(-0.5, bladeWidth);
  const shoulder: Expr = scale(1 - raceme, height);
  const lean: Expr = scale(
    footFactor + (1 - raceme) * (0.5 - footFactor),
    width,
  );
  const tip: Expr = scale(0.5, width);
  return {
    type: "model",
    location,
    id: id ?? "grass",
    name: "grass",
    draw,
    parts: [
      {
        id: "blade",
        color: "#7d9a86",
        shape: {
          type: "extrusion",
          outer: [
            { x: mirrored, y: 0 },
            { x: half, y: 0 },
            { x: 0, y: blade },
          ],
          depth: bladeThickness,
        },
      },
      {
        id: "culm",
        color: "#9a8a5c",
        shape: {
          type: "strut",
          radius,
          from: { part: null, reach: { z: foot } },
          to: { part: null, reach: { y: shoulder, z: lean } },
        },
      },
      {
        id: "raceme",
        color: "#c9b98f",
        shape: {
          type: "strut",
          radius,
          from: { part: "culm", align: { y: "max" } },
          to: { part: null, reach: { y: height, z: tip } },
        },
      },
    ],
    repeats: [
      {
        // The blades stand half a step round from the first culm's bearing.
        parts: ["blade"],
        at: { part: null, turn: { y: 180 / blades } },
        course: { type: "circle" },
        count: blades,
      },
      {
        parts: ["culm", "raceme"],
        at: { part: null, turn: { y: culmBearing } },
        course: { type: "circle" },
        count: culms,
        joints: [
          {
            id: "culm",
            kind: "hinge",
            at: {
              part: "culm",
              align: { y: "min" },
              axes: "model",
              facing: { out: { x: 1, y: 0, z: 0 }, along: "y" },
            },
            carries: ["culm", "raceme"],
            rides: null,
            travel: 90,
            reverse: 90,
          },
        ],
      },
    ],
    connections: [
      {
        parent: { part: null, reach: { z: crown } },
        child: { part: "blade", turn: { x: -bladeLean } },
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
}
