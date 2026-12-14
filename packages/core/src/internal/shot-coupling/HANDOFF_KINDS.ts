import { IAutoMovieInteractionEvent } from "@automovie/interface";

/**
 * The four handoff kinds in emission order, each with the end it fires at.
 */
export const HANDOFF_KINDS: ReadonlyArray<
  readonly [IAutoMovieInteractionEvent["kind"], "start" | "end"]
> = [
  ["grab", "start"],
  ["attach", "start"],
  ["detach", "end"],
  ["release", "end"],
];
