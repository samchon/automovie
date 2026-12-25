import type { AutoMovieArchetypeRelayBaton } from "../../models/sport/equipment/AutoMovieArchetypeRelayBaton";

/**
 * What a relay baton measures where its author says nothing, metres: the
 * longest the rule admits and the middle of its diameters. The rule asks for a
 * hollow tube and gives no wall, so that is estimated.
 *
 * @reference World Athletics, Competition and Technical Rules, 2020 edition,
 *   Technical Rule 24.5, https://athletics.lv/file/download/61151: a baton 0.28 to
 *   0.30 m long, 38 to 42 mm across and at least 50 g
 */
export const RELAY_BATON_REFERENCE = {
  length: 0.3,
  diameter: 0.04,
  wall: 0.0015,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeRelayBaton.Dimension, number>>
>;
