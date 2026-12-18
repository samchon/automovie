import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanOperationTiming } from "../../timing/IHumanOperationTiming";
import { prepareFlightTetherLaw } from "./prepareFlightTetherLaw";

/**
 * Time the first measured rebound window of a tethered fall.
 *
 * `prepareFlightTetherLaw` supplies the slack and elastic instants. Longer
 * oscillation remains an authored clock span, since the operation's declared
 * end is a theatrical window rather than a physical event.
 */
export function timeFlightTether<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: Omit<IAutoMovieMotionHumanFlight.ITether<Instant>, "phases">,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const tether: ReturnType<typeof prepareFlightTetherLaw> = prepareFlightTetherLaw(
    context,
    props,
    0,
    props.velocity,
  );
  if (!tether.success) return { ...tether, value: null };
  const { taut, lowest } = tether.value.measure;
  if (!Number.isFinite(lowest))
    return refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: "velocity",
      value: props.velocity,
      reason: "the cord has no finite first rebound to time by",
      fix: "give the phase explicit seconds or a vertical motion that rebounds",
    }, context.offset);
  return {
    ...tether,
    value: {
      seconds: lowest,
      events: [
        { name: "taut", time: taut },
        { name: "lowest", time: lowest },
        { name: "rebound", time: lowest },
      ],
      uses: [],
    },
  };
}
