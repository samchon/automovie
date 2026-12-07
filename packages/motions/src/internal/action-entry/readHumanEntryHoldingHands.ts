import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

/** Read the entry's holding hands in left-to-right order. */
export function readHumanEntryHoldingHands(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
): readonly AutoMovieHumanSide[] {
  return [
    ...(context.entry.holds.left === prop ? (["left"] as const) : []),
    ...(context.entry.holds.right === prop ? (["right"] as const) : []),
  ];
}
