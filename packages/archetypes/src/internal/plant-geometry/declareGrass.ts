import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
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
  detail?: AutoMovieArchetypeDetail.TMode,
): IAutoMovieModelDeclaration<AutoMovieArchetypeGrass.Affordance, Dimension> {
  const height: Expr = { dimension: "height" };
  const width: Expr = { dimension: "width" };
  const blade: Expr = { dimension: "blade" };
  const bladeWidth: Expr = { dimension: "bladeWidth" };
  const crown: Expr = scaled(form.crown, scaled(0.5, width));
  const half: Expr = scaled(0.5, bladeWidth);
  const mirrored: Expr = scaled(-0.5, bladeWidth);
  // Fold both halves of a blade into a shallow V and taper the fold to the tip.
  const depth = scaled<Dimension>(0.5, form.bladeThickness);
  const section = (at: number, share: number): AutoMovieArchetypeSketch.ISection<Dimension> => {
    const edge = scaled(share, half);
    const other = scaled(share, mirrored);
    const crease = scaled(share, depth);
    return AutoMovieArchetypeSketch.section(scaled(at, blade), [
      { point: [edge, 0], corner: true },
      { point: [edge, crease], corner: true },
      { point: [0, 0], corner: true },
      { point: [other, crease], corner: true },
      { point: [other, 0], corner: true },
      { point: [0, scaled(-1, crease)], corner: true },
    ]);
  };
  return {
    type: "model",
    location,
    id: id ?? "grass",
    name: "grass",
    draw,
    parts: [],
    groups: [
      {
        index: "bladeRow",
        count: {
          name: "blades",
          value: form.blades,
          least: 0,
          most: MOST_COPIES,
          reason: "Each blade rises from the crown.",
        },
        atFirst: {
          parts: [
            {
              id: "blade",
              roughness: 0.8,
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
          ],
          repeats: [
            {
              // The blades stand half a step round from the first culm's bearing.
              parts: ["blade"],
              at: { part: null, turn: { y: { operator: "/", left: 180, right: form.blades } } },
              course: { type: "circle" },
              count: form.blades,
              joints: [leaning("blade", ["blade"])],
            },
          ],
          connections: [
            {
              parent: { part: null, reach: { z: crown } },
              child: { part: "blade", turn: { x: scaled<Dimension>(-1, form.bladeLean) } },
            },
          ],
          drawings: detail !== "high" ? [] : [
            {
              part: "blade",
              form: AutoMovieArchetypeSketch.loft([
                section(0, 1),
                section(0.5, 0.5),
                AutoMovieArchetypeSketch.section(blade, [{ point: [0, 0] }]),
              ]),
            },
          ],
        },
      },
      {
        index: "culmRow",
        count: {
          name: "culms",
          value: form.culms,
          least: 0,
          most: MOST_COPIES,
          reason: "Each culm rises from the crown.",
        },
        atFirst: {
          parts: [
            {
              // A culm stands halfway out in the crown.
              id: "culm",
              roughness: 0.8,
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
              roughness: 0.8,
              color: colors.raceme,
              shape: {
                type: "strut",
                radius: form.racemeRadius,
                from: { part: "culm", station: { at: difference<Dimension>(1, form.raceme) } },
                to: { part: "culm", align: { y: "max" } },
              },
            },
          ],
          repeats: [
            {
              parts: ["culm", "raceme"],
              at: { part: null, turn: { y: form.culmBearing } },
              course: { type: "circle" },
              count: form.culms,
              joints: [leaning("culm", ["culm", "raceme"])],
            },
          ],
          fits: [{ parts: ["culm", "raceme"], depth: sum<Dimension>(form.culmRadius, form.racemeRadius) }],
        },
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
}

/** The hinge at the foot of a blade or a culm, by which the wind leans it. */
function leaning(
  id: "blade" | "culm",
  carries: readonly string[],
): IAutoMovieModelJoint {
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
