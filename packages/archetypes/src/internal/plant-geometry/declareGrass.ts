import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";
import { scaled } from "../authored-measures/scaled";

/**
 * Leaf blades that lean out from the crown's edge and narrow to their tips, and
 * flowering culms that fan from inside the crown to the clump's height and
 * width, each with its raceme round its upper end.
 */
export function declareGrass(
  draw: IAutoMovieModelDraw<Dimension>,
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  form: Readonly<AutoMovieArchetypeGrass.IForm>,
  colors: Readonly<Record<AutoMovieArchetypeGrass.Colored, string>>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeGrass.Affordance, Dimension> {
  const height: Expr = { dimension: "height" };
  const width: Expr = { dimension: "width" };
  const blade: Expr = { dimension: "blade" };
  const bladeWidth: Expr = { dimension: "bladeWidth" };
  const crown: Expr = scaled(0.5 * form.crown, width);
  const half: Expr = scaled(0.5, bladeWidth);
  const mirrored: Expr = scaled(-0.5, bladeWidth);
  return {
    type: "model",
    location,
    id: id ?? "grass",
    name: "grass",
    draw,
    parts: [
      {
        id: "blade",
        color: colors.blade,
        shape: {
          type: "extrusion",
          outer: [
            { x: mirrored, y: 0 },
            { x: half, y: 0 },
            { x: 0, y: blade },
          ],
          depth: form.bladeThickness,
        },
      },
      {
        // A culm stands halfway out in the crown.
        id: "culm",
        color: colors.culm,
        shape: {
          type: "strut",
          radius: form.culmRadius,
          from: { part: null, reach: { z: scaled(0.5, crown) } },
          to: { part: null, reach: { y: height, z: scaled(0.5, width) } },
        },
      },
      {
        id: "raceme",
        color: colors.raceme,
        shape: {
          type: "strut",
          radius: form.racemeRadius,
          from: { part: "culm", station: { at: 1 - form.raceme } },
          to: { part: "culm", align: { y: "max" } },
        },
      },
    ],
    repeats: [
      {
        // The blades stand half a step round from the first culm's bearing.
        parts: ["blade"],
        at: { part: null, turn: { y: 180 / form.blades } },
        course: { type: "circle" },
        count: form.blades,
        joints: [leaning("blade", ["blade"])],
      },
      {
        parts: ["culm", "raceme"],
        at: { part: null, turn: { y: form.culmBearing } },
        course: { type: "circle" },
        count: form.culms,
        joints: [leaning("culm", ["culm", "raceme"])],
      },
    ],
    connections: [
      {
        parent: { part: null, reach: { z: crown } },
        child: { part: "blade", turn: { x: -form.bladeLean } },
      },
    ],
    fits: [{ parts: ["culm", "raceme"], depth: form.culmRadius + form.racemeRadius }],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
}

/** The hinge at the foot of a blade or a culm, by which the wind leans it. */
function leaning(id: "blade" | "culm", carries: readonly string[]): IAutoMovieModelJoint {
  return {
    id,
    kind: "hinge",
    at: {
      part: id,
      align: { y: "min" },
      axes: "model",
      facing: { out: { x: 1, y: 0, z: 0 }, along: "y" },
    },
    carries,
    rides: null,
    travel: 90,
    reverse: 90,
  };
}

type Dimension = AutoMovieArchetypeGrass.Dimension;

type Expr =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
