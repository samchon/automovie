import type {
  IAutoMovieComposition,
  IAutoMovieIntent,
} from "@automovie/interface";

/**
 * The intent a part begins with.
 *
 * @param node The part.
 * @returns The first intent of a sequence or group, an intent itself, or
 *   undefined for an `at` or an empty group.
 */
export function leadingScheduleIntent(
  node: IAutoMovieComposition,
): IAutoMovieIntent | undefined {
  return node.type === "intent"
    ? node.intent
    : node.type === "at" || node.parts[0] === undefined
      ? undefined
      : leadingScheduleIntent(node.parts[0]);
}
