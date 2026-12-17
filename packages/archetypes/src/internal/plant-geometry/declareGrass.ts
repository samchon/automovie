import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeGrass } from "../../nature/AutoMovieArchetypeGrass";
import { GRASS_PROPORTIONS } from "./GRASS_PROPORTIONS";

/**
 * Leaf blades that lean out from the crown's edge and narrow to their tips, and
 * flowering culms that fan from inside the crown to the clump's height and
 * width, each topped by its raceme.
 */
export function declareGrass(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeGrass.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGrass.Affordance,
  AutoMovieArchetypeGrass.Dimension
> {
  const { height, width, blade, bladeWidth, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeGrass.Dimension, number>
    >;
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
  const crown: number = (share * width) / 2;
  const foot: number = crown / 2;
  const spread: number = width / 2 - foot;
  return {
    id,
    name: "grass",
    dimensions,
    parts: [
      {
        id: "blade",
        color: "#7d9a86",
        shape: {
          type: "extrusion",
          outer: [
            { x: -bladeWidth / 2, y: 0 },
            { x: bladeWidth / 2, y: 0 },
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
          to: {
            part: null,
            reach: {
              y: height * (1 - raceme),
              z: foot + spread * (1 - raceme),
            },
          },
        },
      },
      {
        id: "raceme",
        color: "#c9b98f",
        shape: {
          type: "strut",
          radius,
          from: { part: "culm", align: { y: "max" } },
          to: { part: null, reach: { y: height, z: width / 2 } },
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
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
