import type { IAutoMovieMotionHumanResponseLatencyValue } from "./IAutoMovieMotionHumanResponseLatencyValue";

/**
 * How long a person takes to answer a cue it was waiting for: a spoken command,
 * a drum's signal, a gunshot. The latency a synced action is moved by
 * (`IAutoMovieMotionHumanChainCore.ISync.latency`), drawn per performer.
 *
 * `reaction` is a simple reaction to a heard signal: the generic `heard`
 * reaction band, drawn by the same draw `AutoMovieMotionHumanVariation`'s
 * `reaction` mechanism uses inside an action. When the command was announced by
 * its preparatory word, a person who anticipates is already moving: the
 * `anticipation` axis buys a lead of up to 0.05 s. Morale scales the time
 * (hesitation). The result is floored at 0.1 s, the shortest reaction an
 * athletics start counts as valid. A `{ mean, spread }` draws a normal delay for an act
 * that is not a reaction, floored at 0.
 *
 * A latency varies when a person answers, never whether: an outcome such as a
 * man who does not fire is the author's.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanResponse {
  /** One person's latency. What a latency is drawn as. */
  export type Latency = "reaction" | IAutoMovieMotionHumanResponseLatencyValue;
}
