import type { AutoMovieArchetypeRelayBaton } from "../../models/sport/equipment/AutoMovieArchetypeRelayBaton";

/**
 * What a relay baton measures where its author says nothing, metres: the longest
 * the rule admits and the middle of its diameters (`RELAY_BATON_RULE_SOURCE`).
 * The rule asks for a hollow tube and gives no wall, so that is authored.
 */
export const RELAY_BATON_REFERENCE = {
  length: 0.3,
  diameter: 0.04,
  wall: 0.0015,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeRelayBaton.Dimension, number>>
>;
