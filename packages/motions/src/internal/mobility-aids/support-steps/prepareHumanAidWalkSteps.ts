
import type { IHumanAidWalkStepsContext } from "./IHumanAidWalkStepsContext";
import type { IHumanAidWalkStepsSteps } from "./IHumanAidWalkStepsSteps";
import { HUMAN_AID_WALK_STEPS_SETTLE } from "./HUMAN_AID_WALK_STEPS_SETTLE";
import { quantity as humanSkillQuantity } from "../../striking-timing/human-skill/quantity";
import { prepareJitter as humanSkillPrepareJitter } from "../../striking-timing/human-skill/prepareJitter";

/**
 * How an aided walk spends one station's authored duration on its feet, by the
 * walker's skill and the take's seed. The station's duration and the aid's
 * advance are the author's (`HumanAidWalk.track` stages the aid from them
 * alone), so skill and seed act only inside the station.
 *
 * A walker's station is three equal thirds at every skill: the frame
 * advances on both feet, so the aid already leads the steps, and each step's
 * third is the least over which the support planner's stepping shin keeps a
 * path without an out-and-back spike (the `reversal` verdict), so no time is
 * taken from it. A cane or crutch station opens on both feet for `SETTLE` of
 * it, a share that falls from the novice's to none on the `sequencing` axis: a
 * skilled user swings the aid with the opposite step (a two-point pattern), a
 * novice lets the aid lead and steadies on it before the step leaves the
 * floor. The two steps share the rest: the lead step's time is drawn by the
 * two-level timing law of `HumanSkill.jitter` (Wing and Kristofferson 1973)
 * about half of it, bounded to half again either way, and the trailing step
 * takes what remains.
 * The skill fixes the settle's share and the timing law; the station fixes
 * the draw and the seconds.
 * Parameter context: The walk's skill and draw streams.
 * Parameter walker: Whether the aid is a walker, which advances on both feet.
 * Returns: The reader of the station's stance, lead step and trailing step
 * duration, from the station's place in the route and its authored duration.
 */
export function prepareHumanAidWalkSteps(
  context: IHumanAidWalkStepsContext,
  walker: boolean,
): (index: number, duration: number) => IHumanAidWalkStepsSteps {
  if (walker)
    return (
      _index: number,
      duration: number,
    ): IHumanAidWalkStepsSteps => ({
      settle: duration / 3,
      lead: duration / 3,
      trail: duration / 3,
    });
  const share: number = humanSkillQuantity(
    context.skill,
    "sequencing",
    HUMAN_AID_WALK_STEPS_SETTLE[0],
    HUMAN_AID_WALK_STEPS_SETTLE[1],
  );
  const jitter: ReturnType<typeof humanSkillPrepareJitter> =
    humanSkillPrepareJitter(context.skill);
  return (index: number, duration: number): IHumanAidWalkStepsSteps => {
    const settle: number = duration * share;
    const half: number = (duration - settle) / 2;
    const lead: number = Math.min(
      1.5 * half,
      Math.max(0.5 * half, jitter(context.random(`step${index}`), half)),
    );
    return { settle, lead, trail: 2 * half - lead };
  };
}
