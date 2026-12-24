import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { withReference } from "../authored-measures/withReference";
import { DINGHY_BANDS } from "./DINGHY_BANDS";
import { DINGHY_HULL_SOURCE } from "./DINGHY_HULL_SOURCE";
import { DINGHY_REFERENCE } from "./DINGHY_REFERENCE";
import { DINGHY_RIG_SOURCE } from "./DINGHY_RIG_SOURCE";
import { DINGHY_UNITS } from "./DINGHY_UNITS";

type Dimension = AutoMovieArchetypeDinghy.Dimension;

/** The dinghy's sizes: the published boat's or its author's, and the authored rest. */
export function drawDinghy(
  params: AutoMovieArchetypeDinghy.IParams,
  seed?: number,
): IAutoMovieModelDraw<Dimension> {
  const { bands, limits } = statedOrPublished<Dimension>(
    DINGHY_BANDS,
    DINGHY_UNITS,
    params,
  );
  return withReference<Dimension>(
    {
      family: "dinghy",
      units: DINGHY_UNITS,
      seed,
      fixed: params,
      bands,
      limits: {
        ...limits,
        mass: authoredLimit<Dimension>(
          "kg",
          `Supply the complete rigged dinghy mass in kilograms (${DINGHY_HULL_SOURCE}; ${DINGHY_RIG_SOURCE}).`,
        ),
        ...(params.boom === undefined
          ? {}
          : { boom: authoredLimit<Dimension>("m", "The boom has a length.") }),
        ...(params.mastAhead === undefined
          ? {}
          : { mastAhead: authoredLimit<Dimension>("m", "The mast stands ahead of the middle.") }),
      },
      laws: {
        ...openLaws<Dimension>(params, {
          boom: scaled(0.64, quantity<Dimension>("length")),
          mastAhead: scaled(0.25, quantity<Dimension>("length")),
        }),
        luff: {
          type: "section-side",
          section: "triangle",
          area: "mainArea",
          other: "boom",
        },
      },
      constraints: [
        {
          terms: { floorHeight: 1, floorBoard: -1, draft: 1, plank: -1, bilge: -1 },
          minimum: 0,
          reason: "The cockpit floor lies over the hull's chines.",
        },
        {
          terms: { rim: 1, floorHeight: -1 },
          minimum: 0.1,
          reason: "The hull's sides stand over the cockpit floor.",
        },
        {
          terms: { length: 0.17, boardAhead: -1, boardChord: -0.5 },
          minimum: 0.01,
          reason: "The daggerboard's slot lies in the flat of the bottom.",
        },
        {
          terms: { mastAhead: 1, length: -0.2, mastDiameter: -0.5 },
          minimum: 0,
          reason: "The mast stands ahead of the cockpit.",
        },
        {
          terms: { gooseneck: 1, trunkTop: -1, boardDepth: -1, boomDiameter: -0.5 },
          minimum: 0.06,
          reason: "The boom swings over the raised daggerboard.",
        },
        {
          terms: { trunkTop: 1, floorHeight: -1 },
          minimum: 0.05,
          reason: "The daggerboard's case stands over the cockpit floor.",
        },
        {
          terms: { length: 0.5, mastAhead: -1, jibClewAhead: -1 },
          minimum: 0.1,
          reason: "The jib stands between the mast and the bow.",
        },
      ],
      choices: {
        jib: { value: params.jib ?? "fitted", options: { fitted: {}, none: {} } },
      },
    },
    DINGHY_REFERENCE,
  );
}
