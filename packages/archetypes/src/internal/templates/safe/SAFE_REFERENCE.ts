import type { AutoMovieArchetypeSafe } from "../../../templates/furniture/AutoMovieArchetypeSafe";
import { SAFE_INCH } from "./SAFE_INCH";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

export const SAFE_REFERENCE: Readonly<Record<AutoMovieArchetypeSafe.Dimension, number>> = {
  height: 59.25 * SAFE_INCH,
  width: 30 * SAFE_INCH,
  depth: 26 * SAFE_INCH,
  clearHeight: 51.75 * SAFE_INCH,
  clearWidth: (22 + 5 / 16) * SAFE_INCH,
  door: 4.75 * SAFE_INCH,
  wall: 0.05,
  shelfThickness: 0.015,
  swing: 110,
  handleHeight: 0.9,
  handleInset: 0.16,
  handleLength: 0.16,
  handleDiameter: 0.02,
  handleClearance: 0.05,
  handleTurn: 90,
  dialHeight: 1.1,
  dialDiameter: 0.08,
  dialDepth: 0.03,
  mass: 1081 * AutoMovieArchetypeUnits.POUND,
};
