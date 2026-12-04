import { AutoMovieArchetypeQuadrupedGait } from "../../../animals/AutoMovieArchetypeQuadrupedGait";

import type { IPlan } from "./IPlan";
import type { IEvent } from "./IEvent";
import { LIMBS } from "./LIMBS";
import type { IStride } from "./IStride";

/**
 * The ride's stride events: every hoof landing, `<limb>On`, and each change
 * of gait or lead, `gait:<from>-<to>` and `lead:<from>-<to>`, at the left
 * fore's landing that starts the stride where it takes effect, which a shift
 * at a change (`gaitChangeShift`) may move off the stride's integer phase.
 * Parameter plan: The built stride plan.
 * Parameter standing: Whether the ride departs from standing, so the hooves'
 * phase-zero landings are the neutral stance and not events.
 * Parameter slide: Film second hind landings stop being events because an arena
 * slide holds the hinds down; Infinity without one.
 * Returns: The events in limb then stride order.
 */
export function events(
  plan: IPlan,
  standing: boolean,
  slide: number,
): IEvent[] {
  const result: IEvent[] = [];
  for (const limb of LIMBS)
    for (let m: number = 0; plan.landing(limb, m) <= plan.total; m++) {
      const phase: number = plan.landing(limb, m);
      if (phase === 0 && standing) continue;
      const seconds: number = plan.secondsAt(phase);
      if (!limb.endsWith("Hind") || seconds < slide)
        result.push({ time: seconds, label: `${limb}On` });
    }
  for (let n: number = 1; n <= plan.total; n++) {
    const was: IStride = plan.strideOf(n);
    const will: IStride = plan.strideOf(n + 1);
    if (was.gait !== will.gait)
      result.push({
        time: plan.secondsAt(plan.landing("leftFore", n)),
        label: `gait:${was.gait}-${will.gait}`,
      });
    else if (
      was.lead !== will.lead &&
      AutoMovieArchetypeQuadrupedGait.LEADED.includes(will.gait)
    )
      result.push({
        time: plan.secondsAt(plan.landing("leftFore", n)),
        label: `lead:${was.lead}-${will.lead}`,
      });
  }
  return result;
}
