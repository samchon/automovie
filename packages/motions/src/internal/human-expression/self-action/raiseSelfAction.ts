import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanSelfAction,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanDefaults } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanDominance } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanVariation } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { locatePhaseFailure } from "../../phase-clock/locatePhaseFailure";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { readMotionManner } from "../../phase-clock/readMotionManner";
import { RECOVERY_CUTS } from "../RECOVERY_CUTS";
import type { IHumanSelfActionPlace } from "./IHumanSelfActionPlace";
import type { IHumanSelfActionRaise } from "./IHumanSelfActionRaise";
import { RAISE_PLAN } from "./RAISE_PLAN";
import type { RaiseInstant } from "./RaiseInstant";
import { selfActionGoal } from "./selfActionGoal";

export function raiseSelfAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSelfAction.IParams>,
  raised: IHumanSelfActionRaise,
  pump: boolean,
  count: number,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const p: IAutoMovieMotionHumanSelfAction.IParams = context.params;
  const sides: readonly AutoMovieHumanSide[] = raised.both
    ? ["left", "right"]
    : [AutoMovieMotionHumanDominance.hand(context, p.hand)];
  const goal = (
    side: AutoMovieHumanSide,
    place: IHumanSelfActionPlace,
    drop: number,
  ): IAutoMovieMotionHumanEffectorGoal =>
    selfActionGoal(context, side, place, raised.surface, drop);
  const errors: IAutoMovieMotionError[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  let travel: number = 0;
  for (const side of sides) {
    const measured: ReturnType<ReturnType<typeof AutoMovieMotionHumanReach.prepareMeasure>> =
      AutoMovieMotionHumanReach.prepareMeasure(context, {
        limb: `${side}Arm`,
        side,
        target: goal(side, raised.place, 0).target,
        effector: { type: "hand", side, surface: raised.surface },
      })(0);
    warnings.push(...(measured.warnings ?? []));
    if (measured.success) travel = Math.max(travel, measured.value.travel);
    else errors.push(...measured.errors);
  }
  if (errors.length !== 0)
    return { success: false, value: null, errors, warnings };
  const travelled: ReturnType<typeof AutoMovieMotionHumanVariation.transport> =
    AutoMovieMotionHumanVariation.transport(context, {
      distance: travel,
      target: 0,
    });
  if (!travelled.success) return withContactWarnings(travelled, { warnings });
  const rise: IAutoMovieMotionHumanVariation.IAccurate = travelled.value;
  // A yawn's stretch rises and comes down languidly, each over a share of the
  // yawn unless the skill's transport is longer, and holds for the rest.
  const yawn: readonly IAutoMovieMotionHumanDefault.IValued[] =
    raised.shape === "flat"
      ? [
          AutoMovieMotionHumanDefaults.value(context, {
            key: "selfAction.yawn",
          }),
          AutoMovieMotionHumanDefaults.value(context, {
            key: "selfAction.yawnRise",
          }),
        ]
      : [];
  const whole: number | null =
    yawn.length === 0 ? null : (yawn[0]!.value as number);
  const lift: number =
    whole === null
      ? rise.duration
      : Math.max(rise.duration, whole * (yawn[1]!.value as number));
  const stroke: number = pump
    ? count * AutoMovieMotionHumanPhases.pause("beat")
    : whole !== null
      ? Math.max(AutoMovieMotionHumanPhases.pause("brief"), whole - 2 * lift)
      : AutoMovieMotionHumanPhases.pause("long");
  // A swept arm passes its via halfway up and halfway down.
  const via: IHumanSelfActionPlace | null = raised.via;
  const leg: number = via === null ? lift : lift / 2;
  const manner: ReturnType<typeof readMotionManner> = readMotionManner(
    context,
    p.manner,
  );
  if (!manner.success)
    return withContactWarnings(locatePhaseFailure(context, manner), { warnings }, travelled);
  const timed: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<Exclude<RaiseInstant, "start" | "end">>> =
    prepareAuthoredHumanPhaseSequenceResult<Exclude<RaiseInstant, "start" | "end">>(
      context,
      {
        phases: [
          { name: "prepare", length: leg, event: false },
          ...(via === null
            ? []
            : [{ name: "lift" as const, length: leg, event: false }]),
          { name: "strokeStart", length: stroke, still: !pump },
          {
            name: "strokeEnd",
            length: AutoMovieMotionHumanPhases.pause("brief"),
            still: true,
          },
          { name: "recover", length: leg },
          ...(via === null
            ? []
            : [{ name: "lower" as const, length: leg, event: false }]),
        ],
      },
      manner,
    );
  if (!timed.success)
    return withContactWarnings(timed, { warnings }, travelled);
  const phases: IAutoMovieMotionHumanPhases<RaiseInstant> = timed.value;
  const drop: number = 0.2 * manner.value.extent;
  const arm = (
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanReach.IArm<RaiseInstant> => {
    const top: IAutoMovieMotionHumanEffectorGoal = goal(side, raised.place, 0);
    const swept: IAutoMovieMotionHumanEffectorGoal | null =
      via === null ? null : goal(side, via, 0);
    return {
      phases,
      side,
      shape: raised.shape,
      // The elbow hangs as the arm swings up in front: bent, it points down,
      // never out to the side as a hand on the hip holds it.
      elbow: { type: "preset", preset: "hang" },
      stages: pump
        ? [
            {
              type: "stroke",
              stroke: {
                type: "between",
                from: top,
                to: goal(side, raised.place, drop),
              },
              count,
              start: "strokeStart",
              end: "strokeEnd",
              events: "pump",
            },
            // The fist ends each pump on the top and holds it to the recovery.
            { type: "goal", goal: top, start: "recover" },
          ]
        : [
            ...(swept === null
              ? []
              : [{ type: "goal" as const, goal: swept, start: "lift" as const }]),
            { type: "goal", goal: top, start: "strokeStart", end: "recover" },
            ...(swept === null
              ? []
              : [{ type: "goal" as const, goal: swept, start: "lower" as const }]),
          ],
      back: "end",
    };
  };
  const reached: ReturnType<typeof AutoMovieMotionHumanReach.both> = raised.both
    ? AutoMovieMotionHumanReach.both(context, {
        left: arm("left"),
        right: arm("right"),
      })
    : AutoMovieMotionHumanReach.arm(context, arm(sides[0]!));
  const part: IAutoMovieMotionHumanPreparedPart | null = reached.value;
  return withContactWarnings(RAISE_PLAN(context, {
    clocks: [phases],
    parts: [
      part === null ? reached : {
        ...reached,
        value: {
          ...part,
          defaults: [
            ...part.defaults,
            ...yawn.map((
              valued: IAutoMovieMotionHumanDefault.IValued,
            ): IAutoMovieMotionHumanDefault.IValued["use"] => valued.use),
          ],
          variations: [...part.variations, ...rise.uses],
        },
      },
    ],
    interrupts: RECOVERY_CUTS,
  }), { warnings }, travelled, timed);
}
