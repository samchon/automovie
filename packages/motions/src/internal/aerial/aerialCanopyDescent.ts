import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAerial } from "../../airborne/AutoMovieMotionHumanAerial";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";
import { admitHumanEntryBase } from "../action-entry/requireHumanEntryBase";

/**
 * Stage free-fall, canopy inflation and descent to the touchdown instant.
 */
export function aerialCanopyDescent(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanAerial.ICanopyDescent>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const entry = admitHumanEntryBase(context, ["airborne"]);
  if (!entry.success) return entry;
  const { canopy, keys }: AutoMovieMotionHumanAerial.ICanopyDescent = context.params;
  const descent = AutoMovieMotionHumanFlight.prepareFall(context, context.params);
  if (!descent.success) {
    const base = descent.value;
    if (base === null) return { ...descent, value: null };
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{
        name: "descent", length: Math.max(0, ...base.tracks.map(({ end }) => end)), fixed: true, event: false,
      }],
    });
    return { ...descent, value: AutoMovieMotionHumanAuthoring.prepare(context, { phases, base, parts: [] }) };
  }
  const { measure, inflatedDuration, place }: IAutoMovieMotionHumanFlight.IPreparedFall = descent.value;
  const phases: IAutoMovieMotionHumanPhases<AutoMovieMotionHumanAerial.CanopyInstant | "freeFall"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "freeFall", length: measure.open, fixed: true, event: false },
        {
          name: "deploy",
          length: canopy.inflation,
          fixed: true,
          event: false,
        },
        {
          name: "full",
          length: inflatedDuration,
          fixed: true,
          event: false,
        },
      ],
    });
  const placed = place({ phases, open: "deploy", end: "end", keys });
  if (!placed.success && placed.value === null) return { ...placed, value: null };
  const value = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: placed.success ? phases : { ...phases, events: () => [] },
    base: placed.value!,
    parts: [],
    ...(placed.success ? { decisive: "touchdown" } : {}),
  });
  return { ...placed, value };
}
