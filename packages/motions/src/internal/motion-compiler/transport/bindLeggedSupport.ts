import type { IAutoMovieMotionLeggedMoved, IAutoMovieMotionLeggedSupportBinding } from "@automovie/interface";

import type { LeggedCarriage } from "../../nonhuman-locomotion/LeggedCarriage";
import type { ILeggedSupportGeneration } from "./ILeggedSupportGeneration";
import type { ILeggedTimingGeneration } from "./ILeggedTimingGeneration";
import { sameLeggedBinding } from "./sameLeggedBinding";

/**
 * Bind a reached move to its timing and support generations. A terrain edit
 * can keep the timing reader. A supplied ground can observe external state
 * at every fit, even when the binding and its revision are unchanged.
 */
export function bindLeggedSupport(
  timing: ILeggedTimingGeneration,
  binding: IAutoMovieMotionLeggedSupportBinding,
  previous?: ILeggedSupportGeneration,
): ILeggedSupportGeneration {
  if (
    previous !== undefined &&
    previous.timing === timing &&
    previous.result.success &&
    sameLeggedBinding(previous.binding, binding) &&
    !("ground" in binding.value) &&
    previous.carriage !== undefined
  ) return previous;
  let carriage: LeggedCarriage<string> | undefined;
  const result: ILeggedSupportGeneration["result"] = timing.reader.move(
    binding.value,
    (read: LeggedCarriage<string>): void => { carriage = read; },
  );
  if (result.success) {
    // The plan owns its arrays and projected trajectory labels. The entity
    // belongs to the binding owner, including every rig and site record.
    const { plan }: IAutoMovieMotionLeggedMoved<string, string, string> = result.value;
    for (const instant of plan.instants) Object.freeze(instant);
    Object.freeze(plan.instants);
    Object.freeze(plan.cycles);
    Object.freeze(plan);
    Object.freeze(result.value);
    Object.freeze(result);
  }
  return { timing, binding, result, carriage };
}
