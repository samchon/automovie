import type { ContactEdges } from "./ContactEdges";
import type { IBeamContactMode } from "./IBeamContactMode";

/**
 * Thickness in metres of a body that rings by bending: the share of its length that
 * its substance states, otherwise the shortest edge of its shape.
 */
export function beamThickness(
  { slenderness }: IBeamContactMode,
  [length, , shortest]: ContactEdges,
): number {
  return slenderness === undefined ? shortest : slenderness * length;
}
