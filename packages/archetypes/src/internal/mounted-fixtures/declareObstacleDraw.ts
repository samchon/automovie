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
import { JERSEY_BARRIER_LOWER_FACE } from "../street-fixtures/JERSEY_BARRIER_LOWER_FACE";
import { TIE_SIZES } from "./TIE_SIZES";
import { fixtureDrawObstacle } from "./fixtureDrawObstacle";

type Dimension = AutoMovieArchetypeObstacle.Dimension;

const length = {
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit: "m",
  source: "Measure the installed component in metres.",
} as const;
const mass = {
  ...length,
  unit: "kg",
  source: "Weigh the assembled obstacle in kilograms.",
} as const;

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
  // A tie of a stated section or length is its author's, none of the read ones.
  const sawn: boolean =
    params.section === undefined &&
      (params.height !== undefined ||
      params.width !== undefined);
  const cut: boolean = params.tieLength === undefined &&
    params.length !== undefined;
  return {
    family: "obstacle",
    units: fixtureDrawObstacle,
    fixed: params,
    seed,
    choices: {
      kind: {
        value: params.kind,
        options: {
          jerseyBarrier: statedOrPublished<Dimension>(OBSTACLE_BANDS.jerseyBarrier, fixtureDrawObstacle, params),
          sandbag: {
            bands: bag.bands,
            limits: {
              ...bag.limits,
              ...statedLimits<Dimension>(params, fixtureDrawObstacle, {
                height: "The bag has a height.",
                width: "The bag has a width.",
                edge: "The bag's long edges are cut back.",
                sag: "The bag's middle sags between two hands.",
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
            limits: {
              mass,
              ...(sawn ? { height: length, width: length } : {}),
              ...(cut ? { length } : {}),
            },
            choices: {
              ...(sawn ? {} : { section: {
                value: params.section,
                options: {
                  "7x9in": { figures: section["7x9in"] },
                  "6x8in": { figures: section["6x8in"] },
                  "7x8in": { figures: section["7x8in"] },
                },
              } }),
              ...(cut ? {} : { tieLength: {
                value: params.tieLength,
                options: {
                  "8ft6in": { figures: span["8ft6in"] },
                  "8ft": { figures: span["8ft"] },
                  "9ft": { figures: span["9ft"] },
                },
              } }),
            },
          },
        },
      },
    },
    constraints: rows(params),
  };
}

/** What a bag's long edge is cut back by where its author states nothing, over its height: authored. */
const BAG_EDGE: number = 0.3;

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
  if (params.kind === "jerseyBarrier")
    return [
      {
        terms: { height: 1, curb: -1, lowerFace: -1 },
        minimum: 0.001,
        reason: "The barrier's upper faces rise from its lower ones.",
      },
      {
        terms: {
          width: 1,
          lowerFace: -2 / Math.tan((JERSEY_BARRIER_LOWER_FACE * Math.PI) / 180),
        },
        minimum: 0.001,
        reason: "The barrier's lower faces end before they meet.",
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
