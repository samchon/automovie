import type { AutoMovieModelUnit, IAutoMovieModelLimit } from "@automovie/interface";

import type { DeckDrawnDimension } from "./DeckDrawnDimension";
import type { Size } from "./Size";

const ISO_5480_SOURCE =
  "ISO 5480:2020, Ships and marine technology - Guardrails for cargo ships, clause 5 (https://cdn.standards.iteh.ai/samples/74627/8b1132a3a0654ce98249a55f7c4ff165/ISO-5480-2020.pdf), which meets the 1966 Load Line Convention's regulation 25(2) and (3)";

function ruleLimit(
  unit: AutoMovieModelUnit,
  minimum: number | null,
  maximum: number | null,
  source: string,
): IAutoMovieModelLimit<Size> {
  return { required: true, minimum, maximum, unit, source };
}

export const DECK_RULES: Readonly<Record<DeckDrawnDimension, IAutoMovieModelLimit<Size>>> = {
  height: ruleLimit("m", 1, null, `${ISO_5480_SOURCE}: 5.1.1, toprails height at least 1 000 mm`),
  toprail: ruleLimit("m", 0.034, null, `${ISO_5480_SOURCE}: 5.3.1, steel toprails outside diameter >= 34 mm`),
  wall: ruleLimit("m", 0.0026, null, `${ISO_5480_SOURCE}: 5.3.1, wall thickness >= 2.6 mm`),
  rail: ruleLimit("m", 0.019, null, `${ISO_5480_SOURCE}: 5.3.3, solid round lower rails diameter >= 19 mm`),
  lowest: ruleLimit("m", 0, 0.23, `${ISO_5480_SOURCE}: 5.1.2, opening below lowest trajectory <= 230 mm`),
  opening: ruleLimit("m", 0, 0.38, `${ISO_5480_SOURCE}: 5.1.3, opening between upper trajectories <= 380 mm`),
  spacing: ruleLimit("m", 0, 1.5, `${ISO_5480_SOURCE}: 5.1.4, distance between stanchions <= 1 500 mm`),
  breadth: ruleLimit("m", 0.06, 0.06, `${ISO_5480_SOURCE}: 5.2, flat bar stanchions 60 mm x 15 mm`),
  thickness: ruleLimit("m", 0.015, 0.015, `${ISO_5480_SOURCE}: 5.2, flat bar stanchions 60 mm x 15 mm`),
};
