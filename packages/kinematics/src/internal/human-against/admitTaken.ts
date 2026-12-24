import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IStrikeLocator } from "../human-strike/IStrikeLocator";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { matchingParry } from "./matchingParry";
import { witnessParry } from "./witnessParry";

export function admitTaken(
  snapshot: IPerformanceSnapshot,
  reader: Reader,
  locators: readonly IStrikeLocator[],
  visit?: IGoalContext["visit"],
): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  const humans = snapshot.timing.humans ?? [];
  const witnesses = new Map<IStrikeLocator, readonly [attack: Reader.IAction, grip: Reader.ICustody]>();
  for (const strike of locators) {
    if (!strike.taken) continue;
    const { row } = strike;
    visit?.(row);
    const parry = matchingParry(strike, humans, locators);
    if (!parry || witnesses.has(parry.locator) || locators.some((
      { row: other },
    ) =>
        other !== row && other.performer === row.performer && other.action === row.action))
      return motionFailure("motion.against", "reference", row.action, "one matching parry at the attack stop",
        "The permitted take has no unique opposing blade.", [row.performer, row.action, "taken"]);
    const witness = witnessParry(reader, strike, parry);
    if (!witness.success) return witness;
    witnesses.set(parry.locator, [row, witness.value]);
  }
  for (const { row, parts } of humans) for (const part of parts) {
    if (
      part.type !== "entered" &&
      part.type !== "enteredStanding" &&
      part.type !== "standingEntry"
    )
      continue;
    for (
      const [index, requirement] of
      (part.props.require?.held ?? []).entries()
    ) {
      const { prop, side, takenBy } = requirement;
      if (!takenBy) continue;
      visit?.(row);
      const parry = locators.find(({ row: other }) =>
        other.performer === takenBy.performer && other.action === takenBy.action);
      const witness = parry && witnesses.get(parry);
      const attack = witness?.[0];
      const grip = witness?.[1];
      if (!attack || attack.interval.end > row.entry ||
          snapshot.timing.actions.some((other) => other.performer === row.performer &&
            other.overlay === null && other.entry >= attack.interval.end &&
            other.entry < row.entry && other.interval.end <= row.entry) ||
          !grip || grip.prop !== prop || grip.carrier !== row.performer ||
          (side !== undefined &&
            grip.site !== (side === "left" ? "gripLeft" : "gripRight")) ||
          !(grip.interval.end > row.entry ||
            (row.entry === reader.interval.end &&
            grip.interval.end === row.entry)))
        return motionFailure("motion.entry", "participant", prop, "the same grip through the named parry and entry",
          "The entered blade has no continuous witnessed take.",
          [row.performer, row.action, "require", "held", index, "takenBy"]);
    }
  }
  return { success: true, value: null };
}
