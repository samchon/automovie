import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeKayak } from "../../models/vehicles/water/AutoMovieArchetypeKayak";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { withReference } from "../authored-measures/withReference";
import { KAYAK_BANDS } from "./KAYAK_BANDS";
import { KAYAK_REFERENCE } from "./KAYAK_REFERENCE";
import { KAYAK_UNITS } from "./KAYAK_UNITS";

type Dimension = AutoMovieArchetypeKayak.Dimension;

/** The kayak's sizes: the read boat's or its author's, and the authored rest. */
export function drawKayak(
  params: AutoMovieArchetypeKayak.IParams,
  seed?: number,
): IAutoMovieModelDraw<Dimension> {
  const { bands, limits } = statedOrPublished<Dimension>(KAYAK_BANDS, KAYAK_UNITS, params);
  return withReference<Dimension>(
    {
      family: "kayak",
      units: KAYAK_UNITS,
      seed,
      fixed: params,
      bands,
      limits: {
        ...limits,
        ...(params.seatWidth === undefined
          ? {}
          : { seatWidth: authoredLimit<Dimension>("m", "The seat has a width.") }),
        ...(params.footSpacing === undefined
          ? {}
          : { footSpacing: authoredLimit<Dimension>("m", "The feet stand apart.") }),
      },
      // Both follow the hull's flat bottom, whose width is a share of the beam.
      laws: openLaws<Dimension>(params, {
        seatWidth: scaled(0.51, quantity<Dimension>("beam")),
        footSpacing: scaled(0.325, quantity<Dimension>("beam")),
      }),
      constraints: [
        {
          terms: { depth: 1, draft: -1 },
          minimum: 0.05,
          reason: "The gunwale stands over the water.",
        },
        {
          terms: { length: 0.35, cockpitLength: -0.5 },
          minimum: 0.05,
          reason: "The decks close the hull ahead of the cockpit and behind it.",
        },
        {
          terms: { beam: 0.87, cockpitWidth: -1, coaming: -1 },
          minimum: 0,
          reason: "The deck runs along both sides of the cockpit.",
        },
        {
          terms: { cockpitWidth: 1, seatWidth: -1 },
          minimum: 0,
          reason: "The paddler reaches the seat through the cockpit.",
        },
        {
          terms: { beam: 0.52, seatWidth: -1 },
          minimum: 0,
          reason: "The seat stands on the flat of the bottom.",
        },
        {
          terms: { seatHeight: 1, wall: -1 },
          minimum: 0.01,
          reason: "The seat stands over the hull's bottom.",
        },
        {
          terms: { cockpitLength: 0.39, seatAstern: -1, seatDepth: -0.5 },
          minimum: 0.05,
          reason: "The seat and its back stand inside the cockpit.",
        },
        {
          terms: { footAhead: 1, footTravel: -1, seatAstern: 1, seatDepth: -0.5 },
          minimum: 0.2,
          reason: "The footbraces stay ahead of the seat.",
        },
        {
          terms: { length: 0.35, footAhead: -1, footTravel: -1, plateHeight: -0.5 },
          minimum: 0.05,
          reason: "The footbraces stay behind the bow's closing sides.",
        },
        {
          terms: { footSpacing: 1, plateWidth: -1 },
          minimum: 0.01,
          reason: "The two footbraces stand side by side.",
        },
      ],
    },
    KAYAK_REFERENCE,
  );
}
