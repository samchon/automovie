import type { IAutoMovieCompilerFinding } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IRefusable } from "./IRefusable";
import { refuseAction } from "./refuseAction";

/**
 * Collect the actions that a law refuses, each once with all its errors.
 *
 * @param joined The actions that cannot be played without a given one.
 */
export function collectRefusals(joined: (action: IHumanAction) => readonly IHumanAction[]): {
  has(action: IHumanAction): boolean;
  add(action: IHumanAction, errors: readonly IAutoMovieCompilerFinding[]): void;
  /** The failure of the law, or null while nothing is refused. */
  failure(): Extract<IRefusable<never>, { success: false }> | null;
} {
  const found = new Map<IHumanAction, Set<IAutoMovieCompilerFinding>>();
  return {
    has: (action) => found.has(action),
    add(action, errors) {
      for (const one of [action, ...joined(action)]) {
        const known = found.get(one) ?? new Set<IAutoMovieCompilerFinding>();
        found.set(one, known);
        for (const error of errors) known.add(error);
      }
    },
    failure: () => found.size ? { success: false, value: null,
      errors: [...new Set([...found.values()].flatMap((errors) => [...errors]))],
      refusals: [...found].map(([{ row }, errors]) => refuseAction(row, [...errors])) } : null,
  };
}
