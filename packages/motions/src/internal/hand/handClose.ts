import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHandClosure } from "./prepareHandClosure";

/**
 * Closes the hand's digits on a site at an instant, holds them, and opens
 * them again: on a prop, on another performer, or on the performer's own
 * body.
 */
export function handClose<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanHand.IClose<Instant>,
  approach: IAutoMovieMotionHumanHand.IAperture | undefined,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const result: ReturnType<typeof prepareHandClosure> = prepareHandClosure(
    context,
    props,
    approach,
  );
  return result.success ? { ...result, value: result.value.part } : result;
}
