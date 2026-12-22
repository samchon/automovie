import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import { OBSTACLE_BANDS } from "../outdoor-structures/OBSTACLE_BANDS";
import { SANDBAG_STACK } from "../outdoor-structures/SANDBAG_STACK";
import { TIE_SIZES } from "./TIE_SIZES";
import { fixtureDrawObstacle } from "./fixtureDrawObstacle";

const length = {
  minimum: 0, maximum: null, open: "minimum", required: true,
  unit: "m", source: "Measure the installed component in metres.",
} as const;
const mass = {
  ...length, unit: "kg", source: "Weigh the assembled obstacle in kilograms.",
} as const;

/** A dimension belongs to the selected obstacle only. */
export function declareObstacleDraw(
  params: AutoMovieArchetypeObstacle.IParams,
  seed?: number,
): IAutoMovieModelDraw<AutoMovieArchetypeObstacle.Dimension> {
  const section = TIE_SIZES.section.crosstie!;
  const span = TIE_SIZES.length.crosstie!;
  return {
    family: "obstacle",
    units: fixtureDrawObstacle,
    fixed: params,
    seed,
    choices: {
      kind: {
        value: params.kind,
        options: {
          jerseyBarrier: { bands: OBSTACLE_BANDS.jerseyBarrier },
          sandbag: {
            bands: OBSTACLE_BANDS.sandbag,
            limits: { mass },
            laws: {
              height: { operator: "/", left: SANDBAG_STACK.height, right: SANDBAG_STACK.bags },
              width: { operator: "/", left: SANDBAG_STACK.width, right: SANDBAG_STACK.bags },
            },
          },
          crowdBarrier: {
            limits: {
              length, height: length, tube: length, spacing: length, foot: length, mass,
              bottomRail: { ...length, maximum: "height", open: "both" },
              picket: { ...length, maximum: "spacing", open: "both" },
            },
          },
          ropeAndPosts: {
            limits: {
              length, height: length, base: length, ropeDiameter: length, mass,
              post: { ...length, maximum: "length", open: "both" },
              plate: { ...length, maximum: "height", open: "both" },
            },
          },
          crosstie: {
            limits: { mass },
            choices: {
              section: {
                value: params.section,
                options: {
                  "7x9in": { figures: section["7x9in"] },
                  "6x8in": { figures: section["6x8in"] },
                  "7x8in": { figures: section["7x8in"] },
                },
              },
              tieLength: {
                value: params.tieLength,
                options: {
                  "8ft6in": { figures: span["8ft6in"] },
                  "8ft": { figures: span["8ft"] },
                  "9ft": { figures: span["9ft"] },
                },
              },
            },
          },
        },
      },
    },
  };
}
