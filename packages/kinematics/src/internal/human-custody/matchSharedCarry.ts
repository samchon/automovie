import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { ISharedCarryRole } from "./ISharedCarryRole";

/**
 * Find the action by which every holder of a load states the same carry.
 *
 * @returns The roles, the asking performer's first.
 */
export function matchSharedCarry(
  row: Reader.IAction,
  part: ISharedCarryRole["part"],
  actions: readonly IHumanAction[],
): IAutoMovieResult<readonly ISharedCarryRole[], IAutoMovieCompilerFinding, null> {
  const { prop, holders } = part.props;
  const carriers = new Set(holders.map(({ subject }) => subject ?? row.performer));
  if (!carriers.delete(row.performer)) return motionFailure("motion.custody", "reference", row.performer,
    "a holder of this load", "The acting performer has no grip.");
  const roles: ISharedCarryRole[] = [{ row, part }];
  for (const performer of carriers) {
    const matches = actions.flatMap((action): ISharedCarryRole[] => action.row.performer !== performer ||
      action.row.interval.end <= row.interval.start || action.row.interval.start >= row.interval.end ? []
      : action.parts.flatMap((other) => other.type === "custodyShare" && other.props.prop === prop
        ? [{ row: action.row, part: other }] : []));
    if (matches.length !== 1) return motionFailure("motion.custody", "conflict", performer,
      "one concurrent path on every holder", "The holder does not declare the shared carry exactly once.");
    roles.push(matches[0]!);
  }
  return { success: true, value: roles };
}
