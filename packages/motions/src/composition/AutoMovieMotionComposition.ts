import type {
  IAutoMovieComposition,
  IAutoMovieCompositionAt,
  IAutoMovieCompositionIntent,
  IAutoMovieCompositionParallel,
  IAutoMovieCompositionSequence,
  IAutoMovieIntent,
} from "@automovie/interface";

/**
 * Construct composition trees while preserving the supplied intent and node
 * references. These helpers do not resolve timing or validate anchor names.
 * Alignment offsets are seconds in the containing composition's clock.
 *
 * @todo Waits for a compiler service that plays a tree of intents: parts one after another,
 *   together, or tied to an instant of an earlier part. None reads these nodes today, so an
 *   author who wants a film uses `AutoMovieMotionHumanChain`.
 */
export namespace AutoMovieMotionComposition {
  /**
   * Normalize a part without copying an existing composition node.
   *
   * A composition contributes itself and a plain intent receives one intent
   * wrapper. No schedule is resolved.
   */
  export function of(part: IAutoMovieComposition.IPart): IAutoMovieComposition {
    // A bare intent is the one untagged member of the part union.
    return "type" in part ? part : intent(part);
  }

  /**
   * Wrap an intent in a composition leaf without copying it.
   *
   * Use it to build a leaf explicitly; `of` applies it to a bare intent part.
   */
  export function intent(value: IAutoMovieIntent): IAutoMovieCompositionIntent {
    return { type: "intent", intent: value };
  }

  /**
   * Build a sequence in the supplied order.
   *
   * The returned parts array is new. Existing child nodes remain shared;
   * durations, anchor validity and start times are resolved later.
   */
  export function sequence(
    ...parts: IAutoMovieComposition.IPart[]
  ): IAutoMovieCompositionSequence {
    return { type: "sequence", parts: parts.map(of) };
  }

  /**
   * Build a group whose children start together when scheduled.
   *
   * The returned parts array is new and retains input order and existing child
   * node references. Construction does not determine the group's duration.
   */
  export function parallel(
    ...parts: IAutoMovieComposition.IPart[]
  ): IAutoMovieCompositionParallel {
    return { type: "parallel", parts: parts.map(of) };
  }

  /**
   * Declare alignment of a part to an earlier anchor.
   *
   * The offset defaults to zero seconds in the composition clock. Omitted
   * instant fields remain absent for the schedule resolver to apply its
   * anchor-event and part-alignment defaults; this helper checks no anchor.
   *
   * @param anchor Anchor identifier resolved by the scheduler.
   * @param part Child to normalize, preserving an existing node's identity.
   * @param offset Seconds after the selected anchor instant.
   * @param instant Optional anchor event/index and child alignment instant.
   */
  export function at(
    anchor: string,
    part: IAutoMovieComposition.IPart,
    offset: number = 0,
    instant: IAutoMovieComposition.IAlignment = {},
  ): IAutoMovieCompositionAt {
    // Copy only the alignment fields, so a wider object cannot replace the
    // tag, anchor, offset or part, and an absent field stays absent.
    return {
      type: "at",
      anchor,
      offset,
      part: of(part),
      ...(instant.event === undefined ? {} : { event: instant.event }),
      ...(instant.index === undefined ? {} : { index: instant.index }),
      ...(instant.align === undefined ? {} : { align: instant.align }),
    };
  }
}
