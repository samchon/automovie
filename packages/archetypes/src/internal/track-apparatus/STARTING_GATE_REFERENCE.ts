import type { AutoMovieArchetypeStartingGate } from "../../models/sport/field/AutoMovieArchetypeStartingGate";

/**
 * What a starting gate measures where its author says nothing, metres and
 * degrees.
 *
 * - `pitch`: the 20-stall Derby gate's 65 feet over its 20 stalls (Daily Racing
 *   Form, "Churchill to debut new 20-stall starting gate for 2020 Kentucky
 *   Derby": "The 20-stall gate is 65 feet wide",
 *   https://www.drf.com/news/churchill-debut-new-20-stall-starting-gate-2020-kentucky-derby).
 * - `swing`: a front leaf lies along its partition at 90, which leaves the stall
 *   open but for the leaves' thickness.
 */
export const STARTING_GATE_REFERENCE = {
  pitch: (65 * 0.3048) / 20,
  swing: 90,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeStartingGate.Dimension, number>>
>;
