import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";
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
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
    values: Parameters<typeof AutoMovieCoreModelCompiler.derive>[1],
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  const crown: number = law([{ factor: 0.5 * share, powers: { width: 1 } }], {
    width,
  });
  const foot: number = law([{ factor: 0.5, powers: { crown: 1 } }], { crown });
  const spread: number = law(
    [
      { factor: 0.5, powers: { width: 1 } },
      { factor: -1, powers: { foot: 1 } },
    ],
    { width, foot },
  );
  const half: number = law([{ factor: 0.5, powers: { bladeWidth: 1 } }], {
    bladeWidth,
  });
  const mirrored: number = law(
    [{ factor: -0.5, powers: { bladeWidth: 1 } }],
    { bladeWidth },
  );
  const shoulder: number = law(
    [{ factor: 1 - raceme, powers: { height: 1 } }],
    { height },
  );
  const lean: number = law(
    [
      { factor: 1, powers: { foot: 1 } },
      { factor: 1 - raceme, powers: { spread: 1 } },
    ],
    { foot, spread },
  );
  const tip: number = law([{ factor: 0.5, powers: { width: 1 } }], { width });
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
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
