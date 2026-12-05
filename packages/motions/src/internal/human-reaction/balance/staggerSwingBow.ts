import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { prepareHumanFootPoint } from "../../dance-choreography/prepareHumanFootPoint";
import { prepareHumanFootSole } from "../../foot-support/prepareHumanFootSole";
import { prepareMinimizeHumanBrent } from "../../body-fit/prepareMinimizeHumanBrent";
import type { IStaggerRecoveryStep } from "./stagger-recover/IStaggerRecoveryStep";
import { chooseStaggerSwingBow } from "./stagger-swing-bow/chooseStaggerSwingBow";
import { prepareStaggerSwingBowNeed } from "./stagger-swing-bow/prepareStaggerSwingBowNeed";

/**
 * The lateral bow keeping a stagger's swinging foot clear of the standing one.
 *
 * The swing's walking-foot curve is read at no bow. Where the swinging sole's
 * outline runs alongside the standing sole's (their extents along the swing
 * overlap), the bow is the least that carries it past on either side through
 * the profile `16 u^2 (1 - u)^2`, maximized over the swing by Brent's method
 * (Brent 1973, ch. 5). The side needing the smaller bow is taken, no wider
 * than two sole lengths, and none where a side already clears. The outlines
 * are the body's own (`HumanFoot.sole`), and the bow is fixed for the whole
 * swing, so the foot leaves and joins its stances where they stand.
 *
 * @param body The body.
 * @param step The recovery step.
 * @param standing The standing foot's placement through the swing.
 * @param normal The horizontal unit the bow displaces the swinging ankle
 *   along, the swing's travel turned a quarter turn.
 * @param swing The swinging foot at a second at no bow, as displayed.
 * @returns The signed bow, metres along `normal`.
 */
export function staggerSwingBow(
  body: IAutoMovieMotionHumanBody,
  step: IStaggerRecoveryStep,
  standing: IAutoMovieMotionHumanFoot.IPlacement,
  normal: IAutoMovieVector3,
  swing: (t: number) => IAutoMovieMotionHumanWalkFoot.IScheduled,
): number {
  const stance: AutoMovieHumanSide = step.side === "left" ? "right" : "left";
  const fixed: readonly IAutoMovieVector3[] = prepareHumanFootSole(
    body,
    stance,
  )(standing);
  const sole: ReturnType<typeof prepareHumanFootSole> = prepareHumanFootSole(
    body,
    step.side,
  );
  const need: ReturnType<typeof prepareStaggerSwingBowNeed> =
    prepareStaggerSwingBowNeed(fixed, normal);
  const minimum: ReturnType<typeof prepareMinimizeHumanBrent> =
    prepareMinimizeHumanBrent(HUMAN_ARM_TRAJECTORY_STEP);
  // The least bow on each side over the swing, the largest of each second's
  // need found by Brent's method (`minimizeHumanBrent`) to the display's
  // frame (`STEP`).
  function largest(side: 0 | 1): number {
    return -minimum(
      (t: number): number => {
        const foot: IAutoMovieMotionHumanWalkFoot.IScheduled = swing(t);
        return -need(sole(foot.placement), foot.swing?.u ?? 0)[side];
      },
      step.start,
      step.land,
    ).value;
  }
  return chooseStaggerSwingBow(
    largest(0),
    largest(1),
    2 *
      AutoMovieEngineVector3.distance(
        prepareHumanFootPoint(body, step.side, "toe")()(step.from),
        prepareHumanFootPoint(body, step.side, "heel")()(step.from),
      ),
  );
}
