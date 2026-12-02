import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanGetUp,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";

/*
 * Getting up from the floor to standing: from lying on the back or the front,
 * from the hands and knees or crouched, as a crawl ends.
 *
 * Rising from the floor is described by the movement of three body regions
 * (VanSant 1988, Phys Ther 68:185, "Rising from a supine position to erect
 * stance"): the arms, the head and trunk and the legs. The one combination
 * VanSant found most often among adults, though in only a quarter of them, is
 * symmetrical throughout: the trunk flexes forward out of supine with both
 * hands pushing, the body comes through sitting to a squat and stands. That is
 * the `symmetric` pattern, the default from the back. The other end of
 * VanSant's axial scale is a full rotation: the body rolls over to face the
 * floor, presses its palms beside the chest, comes up onto the hands and knees
 * and through a half kneel to standing; that is the `rotation` pattern, the
 * only way up from the front and from the hands and knees, whose first stances
 * it has already passed. The rise is `AutoMovieMotionHumanBase.getUp`'s.
 *
 * Young adults rise from supine to standing in 2.6 s on average at their own
 * pace (Ulbrich et al. 2000, J Am Geriatr Soc 48:1626); the pattern's stances
 * share that time equally (provisional split), the palms' press taking half of
 * the hands-and-knees share, each varied by the performer's skill, style and
 * seed and timed by the manner.
 *
 * Events: one per stance reached (`seated`, `squatting`, `prone`,
 * `palmsDown`, `handsAndKnees`, `halfKneeling`), then `standing`.
 *
 * Not yet: a partial rotation (one hand pushing from the side) and the half
 * kneel out of the symmetric squat, VanSant's other adult variants.
 */
export const getUp: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGetUp.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "getUp",
    // Once standing, into anything a stand can become.
    interrupts: {
      any: [
        { window: { start: "standing", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    plan: act,
  });

/*
 * The supine-to-stand time of a trained young adult, seconds (Ulbrich et al.
 * 2000).
 */
const SECONDS: number = 2.6;

/*
 * The patterns' stances, each with the event of its arrival and its share of
 * a whole rise's stances.
 */
const ROUTES: Readonly<
  Record<IAutoMovieMotionHumanGetUp.Pattern, readonly IStage[]>
> = {
  symmetric: [
    { stage: "sit", event: "seated", share: 1 },
    { stage: "squat", event: "squatting", share: 1 },
    { stage: "stood", event: "standing", share: 1 },
  ],
  rotation: [
    { stage: "prone", event: "prone", share: 1 },
    { stage: "palmsDown", event: "palmsDown", share: 0.5 },
    { stage: "quadruped", event: "handsAndKnees", share: 0.5 },
    { stage: "halfKneel", event: "halfKneeling", share: 1 },
    { stage: "stood", event: "standing", share: 1 },
  ],
};

/*
 * A rise's act: the pattern's remaining stances over the rise transition.
 * Parameter context: The authored pattern, leading foot and manner.
 * Returns: The act.
 * As the transition refuses the entry.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGetUp.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const kind: IAutoMovieMotionHumanBase.Kind = context.entry.base.kind;
  // On the back the body may rise either way; anything else rises by the
  // rotation, from the front past the roll, from the knees or a crouch past
  // the hands and knees as well.
  const supine: boolean =
    kind === "lying" &&
    Math.abs(AutoMovieMotionHumanPose.lain(context.entry.posture).turn) < 90;
  const pattern: IAutoMovieMotionHumanGetUp.Pattern = supine
    ? (context.params.pattern ?? "symmetric")
    : "rotation";
  const whole: readonly IStage[] = ROUTES[pattern];
  const route: readonly IStage[] =
    kind !== "lying"
      ? whole.slice(3)
      : supine
        ? whole
        : whole.slice(1);
  const share: number =
    SECONDS /
    whole.reduce((sum: number, s: IStage): number => sum + s.share, 0);
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      ...(context.params.manner === undefined
        ? {}
        : { manner: context.params.manner }),
      phases: [
        { name: "rising", length: timed(route[0]!, share), event: false },
        ...route.slice(1).map(
          (s: IStage, i: number): IAutoMovieMotionHumanPhases.IPhase<string> => ({
            name: route[i]!.event,
            length: timed(s, share),
          }),
        ),
        { name: route.at(-1)!.event, length: 0 },
      ],
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.getUp(context, {
      phases,
      start: "rising",
      route: route.map(
        (s: IStage): IAutoMovieMotionHumanBase.IRiseStage<string> => ({
          stage: s.stage,
          time: s.event,
        }),
      ),
      ...(context.params.lead === undefined ? {} : { lead: context.params.lead }),
    }),
    decisive: "standing",
    parts: [],
  };
}

/*
 * A stance's length: its share of the whole rise, read at the performer's
 * skill and scattered per performer and occurrence
 * (`AutoMovieMotionHumanVariation.quantity`), keyed by the stance.
 */
function timed(
  stage: IStage,
  share: number,
): IAutoMovieMotionHumanPhases.Length {
  const seconds: number = share * stage.share;
  return {
    type: "range",
    range: {
      key: `getUp.${stage.stage}`,
      novice: seconds,
      elite: seconds,
      unit: "s",
      source: {
        type: "provisional",
        missing:
          "each stance's share of a rise from the floor (the whole is Ulbrich et al. 2000's 2.6 s for young adults), and its spread across skill and trials",
      },
      axis: "timing",
      scatter: [0.12, 0.05],
    },
  };
}

/*
 * One stance of a pattern: the stance, its arrival's event and its share of
 * the rise's time.
 */
interface IStage {
  stage: IAutoMovieMotionHumanBase.RiseStage;
  event: string;
  share: number;
}
