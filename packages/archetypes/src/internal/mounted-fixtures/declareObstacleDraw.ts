import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import { openLaws } from "../authored-measures/openLaws";
import { statedLimits } from "../authored-measures/statedLimits";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { OBSTACLE_BANDS } from "../outdoor-structures/OBSTACLE_BANDS";
import { SANDBAG_STACK } from "../outdoor-structures/SANDBAG_STACK";
import { TIE_SIZES } from "./TIE_SIZES";
import { fixtureDrawObstacle } from "./fixtureDrawObstacle";

type Dimension = AutoMovieArchetypeObstacle.Dimension;

const length = {
  minimum: 0, maximum: null, open: "minimum", required: true,
  unit: "m", source: "Measure the installed component in metres.",
} as const;
const mass = {
  ...length, unit: "kg", source: "Weigh the assembled obstacle in kilograms.",
} as const;

/** What a bag's long edge is cut back by where its author states nothing, over its height: authored. */
const BAG_EDGE: number = 0.3;

/** A dimension belongs to the selected obstacle only. */
export function declareObstacleDraw(
  params: AutoMovieArchetypeObstacle.IParams,
  seed?: number,
): IAutoMovieModelDraw<Dimension> {
  const section = TIE_SIZES.section.crosstie!;
  const span = TIE_SIZES.length.crosstie!;
  const bag = statedOrPublished<Dimension>(
    OBSTACLE_BANDS.sandbag,
    fixtureDrawObstacle,
    params,
  );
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
            bands: bag.bands,
            limits: {
              ...bag.limits,
              ...statedLimits<Dimension>(params, fixtureDrawObstacle, {
                height: "The bag has a height.",
                width: "The bag has a width.",
                edge: "The bag's long edges are cut back.",
              }),
              mass,
            },
            laws: openLaws<Dimension>(params, {
              height: { operator: "/", left: SANDBAG_STACK.height, right: SANDBAG_STACK.bags },
              width: { operator: "/", left: SANDBAG_STACK.width, right: SANDBAG_STACK.bags },
              edge: { operator: "*", left: BAG_EDGE, right: { dimension: "height" } },
            }),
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
              ...statedLimits<Dimension>(params, fixtureDrawObstacle, {
                sag: "The rope's middle hangs below its ends.",
              }),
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
    constraints: rows(params),
  };
}

/** What the sizes of one kind have to keep among themselves. */
function rows(
  params: AutoMovieArchetypeObstacle.IParams,
): readonly IAutoMovieModelConstraint<Dimension>[] {
  if (params.kind === "sandbag")
    return [
      {
        terms: { height: 1, edge: -2 },
        minimum: 0.001,
        reason: "The bag's ends stand upright between their two cut edges.",
      },
      {
        terms: { width: 1, edge: -2 },
        minimum: 0.001,
        reason: "The bag has a flat top between its two cut edges.",
      },
    ];
  if (params.kind === "ropeAndPosts" && params.sag !== undefined)
    return [
      {
        terms: { height: 1, ropeDiameter: -1, sag: -1 },
        minimum: 0,
        reason: "The rope hangs clear of the ground.",
      },
    ];
  return [];
}
