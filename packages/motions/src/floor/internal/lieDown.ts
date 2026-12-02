import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Lying down on the floor from standing into a position: supine, prone, on
 * the left or right side, or sitting with the legs long, crossed or folded to
 * one side. Entered on the knees or crouched over the hands, as a crawl ends,
 * the body goes from the posture it displays through the route's postures
 * after the kneel; any other base is refused.
 *
 * The movement passes through the floor postures people use to get down
 * (VanSant 1988, Phys Ther 68:185, codes the components of the reverse rise):
 * to lie on the back the body sits down onto the floor and rolls back; to lie
 * face down it kneels, goes onto hands and knees and lowers itself forward; to
 * lie on a side it lies on its back and rolls onto that side; to sit it sits
 * down and settles into the sitting. The transition is
 * `AutoMovieMotionHumanBase.lieDown`'s. Each stage takes about 1.2 s
 * (`PHASE`, provisional), varied by the performer's skill, style and seed and
 * timed by the manner, and the position is then held `hold` seconds.
 *
 * Events: `getDown` at the start, the arrival at each posture on the route
 * (`seatContact`, `kneeContact`, `handsDown`, `supine`, `prone`, `lateral`,
 * `seated`) and `settled`.
 */
export const lieDown: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLieDown.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "lieDown",
    // The lying body is cut only once settled.
    interrupts: {
      crawl: [
        {
          window: { start: "settled", end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: 0.4,
        },
      ],
    },
    plan: act,
  });

/*
 * Seconds of each stage, read at the performer's skill and scattered per
 * performer and occurrence (`AutoMovieMotionHumanVariation.quantity`).
 */
const PHASE: IAutoMovieMotionHumanVariation.IRange = {
  key: "lieDown.stage",
  novice: 1.2,
  elite: 1.2,
  unit: "s",
  source: {
    type: "provisional",
    missing:
      "the duration of each component of an adult's descent to the floor, and its spread across skill and trials",
  },
  axis: "timing",
  scatter: [0.12, 0.05],
};

/*
 * The route of floor postures to each position, after standing, with each
 * arrival's event.
 */
const ROUTES: Readonly<
  Record<
    IAutoMovieMotionHumanLieDown.Position,
    readonly (readonly [IAutoMovieMotionHumanBase.FloorPosture, string])[]
  >
> = {
  supine: [
    ["sit", "seatContact"],
    ["supine", "supine"],
  ],
  prone: [
    ["kneel", "kneeContact"],
    ["quadruped", "handsDown"],
    ["prone", "prone"],
  ],
  lateralLeft: [
    ["sit", "seatContact"],
    ["supine", "supine"],
    ["lateralLeft", "lateral"],
  ],
  lateralRight: [
    ["sit", "seatContact"],
    ["supine", "supine"],
    ["lateralRight", "lateral"],
  ],
  sitLong: [
    ["sit", "seatContact"],
    ["sitLong", "seated"],
  ],
  sitCrossed: [
    ["sit", "seatContact"],
    ["sitCrossed", "seated"],
  ],
  sitSide: [
    ["sit", "seatContact"],
    ["sitSide", "seated"],
  ],
};

/*
 * A lie down's act: the route's stages, then the hold, over the floor
 * transition.
 * Parameter context: The authored position, hold and manner.
 * Returns: The act.
 * When the hold is negative, or the entry is a base with no way down.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLieDown.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const position: IAutoMovieMotionHumanLieDown.Position =
    context.params.kind ?? "supine";
  const hold: number = AutoMovieMotionHumanRefusal.Bound.least("hold", context.params.hold ?? 2, 0, "s");
  // Entered on the knees or crouched over the hands, the body is already past
  // the route's kneel.
  const low: boolean = context.entry.base.kind !== "standing";
  const route: readonly (readonly [IAutoMovieMotionHumanBase.FloorPosture, string])[] =
    ROUTES[position].filter(
      ([posture]: readonly [IAutoMovieMotionHumanBase.FloorPosture, string]): boolean =>
        !(low && posture === "kneel"),
    );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      ...(context.params.manner === undefined
        ? {}
        : { manner: context.params.manner }),
      phases: [
        { name: "getDown", length: { type: "range", range: PHASE } },
        ...route.slice(0, -1).map(
          ([, event]: readonly [IAutoMovieMotionHumanBase.FloorPosture, string]): IAutoMovieMotionHumanPhases.IPhase<string> => ({
            name: event,
            length: { type: "range", range: PHASE },
          }),
        ),
        { name: route.at(-1)![1], length: 0 },
        { name: "settled", length: hold, still: true },
      ],
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.lieDown(context, {
      phases,
      start: "getDown",
      route: route.map(
        ([posture, at]: readonly [IAutoMovieMotionHumanBase.FloorPosture, string]): IAutoMovieMotionHumanBase.IFloorStage<string> => ({
          posture,
          time: at,
        }),
      ),
    }),
    decisive: "settled",
    parts: [],
  };
}
