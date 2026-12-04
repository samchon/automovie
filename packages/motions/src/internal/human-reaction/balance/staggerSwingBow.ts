import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../../compose/internal/HUMAN_ARM_TRAJECTORY_STEP";
import { prepareHumanFootPoint } from "../../../posture/internal/prepareHumanFootPoint";
import { prepareHumanFootSole } from "../../../posture/internal/prepareHumanFootSole";
import { prepareMinimizeHumanBrent } from "../../../posture/internal/prepareMinimizeHumanBrent";
import type { IStaggerRecoveryStep } from "./stagger-recover/IStaggerRecoveryStep";
import { chooseStaggerSwingBow } from "./stagger-swing-bow/chooseStaggerSwingBow";
import { prepareStaggerSwingBowNeed } from "./stagger-swing-bow/prepareStaggerSwingBowNeed";

/**
 * The lateral bow that keeps a stagger's swinging foot clear of its standing
 * foot: the swing's prepared walking-foot curve is read inside the swing at no
 * bow, and wherever the swinging sole's outline runs alongside the standing
 * sole's (their extents along the swing overlap), the bow is the least that
 * carries the swinging outline past the standing one across the swing, on
 * either side, through the bow's own profile at that share (`16 u^2 (1 - u)^2`,
 * the bump the displayed swing applies), the largest over the swing found by
 * Brent's method (Brent 1973, ch. 5). The side needing the smaller bow is
 * taken, no wider than two sole lengths; a swing whose outline already clears
 * the standing one on a side bows not at all. The soles' outlines are the
 * body's own (`HumanFoot.sole`), so the clearance scales with the feet, and the
 * bow is fixed for the whole swing, so the foot leaves and joins its stances
 * where they stand.
 * Parameter body: The body.
 * Parameter step: The recovery step.
 * Parameter standing: The standing foot's placement through the swing.
 * Parameter normal: The horizontal unit the bow displaces the swinging ankle along,
 * the swing's travel turned a quarter turn.
 * Parameter swing: The swinging foot at a second at no bow, as displayed.
 * Returns: The signed bow, metres along `normal`.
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
