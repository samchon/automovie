import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitStationarySeat } from "../assisted-transitions/seat/admitStationarySeat";
import { readHumanPerformerBinding } from "../human-performance-reading/readHumanPerformerBinding";
import { admitHumanEntryBase } from "./admitHumanEntryBase";
import { admitHumanEntryFreeHand } from "./admitHumanEntryFreeHand";
import { admitHumanEntryHeld } from "./admitHumanEntryHeld";
import { admitHumanEntryPlanted } from "./admitHumanEntryPlanted";

/**
 * Admit the entry an entered base requires, every field given.
 *
 * Each field is read by the admission that already reads it: the base kind
 * (`admitHumanEntryBase`), the bearing feet (`admitHumanEntryPlanted`), the
 * free hands (`admitHumanEntryFreeHand`), the props held
 * (`admitHumanEntryHeld`), a named partner (`readHumanPerformerBinding`) and
 * supports that rest through the action (`admitStationarySeat`).
 *
 * @param end The action's end, seconds on its clock.
 * @returns The findings of every field that does not hold, or none.
 */
export function admitHumanEntryRequirement(
  context: IAutoMovieMotionHumanActionContext,
  require: IAutoMovieMotionHumanBase.IEntryRequirement,
  end: number,
): IAutoMovieResult<undefined, IAutoMovieMotionError, null> {
  const errors: IAutoMovieMotionError[] = [];
  function read(
    result: IAutoMovieResult<unknown, IAutoMovieMotionError, null>,
  ): void {
    if (!result.success) errors.push(...result.errors);
  }
  if (require.base !== undefined)
    read(admitHumanEntryBase(
      context,
      typeof require.base === "string" ? [require.base] : require.base,
    ));
  if (require.planted !== undefined)
    read(admitHumanEntryPlanted(context, require.planted));
  for (const [i, side] of (require.free ?? []).entries())
    read(admitHumanEntryFreeHand(context, {
      side: side satisfies AutoMovieHumanSide,
      axis: `require.free[${i}]`,
    }));
  for (const [i, held] of (require.held ?? []).entries())
    read(admitHumanEntryHeld(context, {
      ...held,
      axis: `require.held[${i}].prop`,
    }));
  for (const { partner } of require.partner ?? [])
    if (partner !== undefined)
      read(readHumanPerformerBinding(context, partner));
  if (require.stationary === true) read(admitStationarySeat(context, end));
  return errors.length === 0
    ? { success: true, value: undefined }
    : { success: false, value: null, errors };
}
