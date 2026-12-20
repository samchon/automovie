import type { IAutoMovieCompilerRegistry as Registry, IAutoMovieResult } from "@automovie/interface";

import type { IInterceptRequest } from "../human-intercept/IInterceptRequest";
import { motionFailure } from "../motion/motionFailure";
import type { ICallList } from "./ICallList";

/** Keep the thrower's original indices. No receiving clock can be its own input. */
export function interceptPrefix(
  list: ICallList,
  requests: readonly IInterceptRequest[],
): IAutoMovieResult<ICallList, Registry.IRelative<string>, null> {
  const index = new Map<string, Map<string, number>>();
  for (const { performer, action, ordinal } of list.calls) {
    const actions = index.get(performer) ?? new Map<string, number>();
    actions.set(action.id, actions.has(action.id) ? -1 : ordinal);
    index.set(performer, actions);
  }
  const last = new Map<string, number>();
  for (const { part } of requests) {
    const { performer, action } = part.props.against;
    const ordinal = index.get(performer)?.get(action);
    if (ordinal === undefined || ordinal < 0)
      return motionFailure("motion.intercept", "reference", action, "a unique throwing action",
        "The referenced action is absent or ambiguous.", ["against"]);
    last.set(performer, Math.max(last.get(performer) ?? -1, ordinal));
  }
  const calls = list.calls.filter((call) => call.ordinal <= (last.get(call.performer) ?? -1));
  for (const { performer, action } of requests)
    if ((index.get(performer)?.get(action) ?? Infinity) <= (last.get(performer) ?? -1))
      return motionFailure("motion.intercept", "timing", action, "an independent launch",
        "This release depends on a receiver whose time still requires a release.", ["against"]);
  return { success: true, value: { ...list, calls } };
}
