import { checkRuckigProfile } from "./checkRuckigProfile";
import { createRuckigProfileDraft } from "./createRuckigProfileDraft";
import type { IGeneralJerkMove } from "./IGeneralJerkMove";
import type { IGeneralJerkProfile } from "./IGeneralJerkProfile";
import { prepareJerkMove } from "./prepareJerkMove";
import { snapshotRuckigProfile } from "./snapshotRuckigProfile";

/** Fast path lifting symmetric rest-to-rest moves onto `prepareJerkMove`. */
export function liftRestToRestGeneralJerkMove(
  move: IGeneralJerkMove,
  duration?: number,
): IGeneralJerkProfile | null {
  if (
    move.fromVelocity !== 0 ||
    move.toVelocity !== 0 ||
    move.fromAcceleration !== 0 ||
    move.toAcceleration !== 0 ||
    (move.minVelocity !== undefined && move.minVelocity !== -move.maxVelocity) ||
    (move.minAcceleration !== undefined && move.minAcceleration !== -move.maxAcceleration)
  ) {
    return null;
  }
  const simple = prepareJerkMove(
    {
      from: move.from,
      to: move.to,
      rate: move.maxVelocity,
      acceleration: move.maxAcceleration,
      jerk: move.maxJerk,
    },
    duration,
  );
  if (!simple.success) return null;
  const { from, to, ramp, plateau, cruise, jerk } = simple.value;
  const draft = createRuckigProfileDraft(from, 0, 0, to, 0, 0);
  draft.t[0] = ramp;
  draft.t[1] = plateau;
  draft.t[2] = ramp;
  draft.t[3] = cruise;
  draft.t[4] = ramp;
  draft.t[5] = plateau;
  draft.t[6] = ramp;
  const ok = checkRuckigProfile(
    draft,
    "UDDU",
    "NONE",
    jerk,
    move.maxVelocity,
    -move.maxVelocity,
    move.maxAcceleration,
    -move.maxAcceleration,
  );
  return ok ? snapshotRuckigProfile(draft) : null;
}
