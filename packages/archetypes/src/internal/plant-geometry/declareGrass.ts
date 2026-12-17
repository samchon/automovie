import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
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
  const leaves = Array.from({ length: blades }, (_, k) => ({
    part: `blade-${k}`,
    y: (360 * (k + 0.5)) / blades,
  }));
  const culm = Array.from({ length: culms }, (_, k) => ({
    k,
    part: `culm-${k}`,
    turn: { y: (360 * k) / culms + culmBearing },
  }));
  return {
    id,
    name: "grass",
    dimensions,
    parts: [
      ...leaves.map(
        ({ part }): IAutoMovieModelElement => ({
          id: part,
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
        }),
      ),
      ...culm.flatMap(({ k, part, turn }): IAutoMovieModelElement[] => [
        {
          id: part,
          color: "#9a8a5c",
          shape: {
            type: "strut",
            radius,
            from: { part: null, turn, reach: { z: foot } },
            to: {
              part: null,
              turn,
              reach: {
                y: height * (1 - raceme),
                z: foot + spread * (1 - raceme),
              },
            },
          },
        },
        {
          id: `raceme-${k}`,
          color: "#c9b98f",
          shape: {
            type: "strut",
            radius,
            from: { part, align: { y: "max" } },
            to: { part: null, turn, reach: { y: height, z: width / 2 } },
          },
        },
      ]),
    ],
    connections: leaves.map(
      ({ part, y }): IAutoMovieModelConnection => ({
        parent: { part: null, turn: { y }, reach: { z: crown } },
        child: { part, turn: { x: -bladeLean } },
      }),
    ),
    joints: culm.map(
      ({
        k,
        part,
      }): IAutoMovieModelJoint<AutoMovieArchetypeGrass.Affordance> => ({
        id: `culm${k}`,
        kind: "hinge",
        at: {
          part,
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: "y" },
        },
        carries: [part, `raceme-${k}`],
        rides: null,
        travel: 90,
        reverse: 90,
      }),
    ),
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
