import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSurface,
  IAutoMovieMotionHumanSurfaceSnowGlide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "../../../internal/action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../../internal/action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanSurfaceGlide } from "../../../internal/surface-glide/prepareHumanSurfaceGlide";
import { preparePivotSurfaceFoot } from "../../../internal/surface-glide/preparePivotSurfaceFoot";
import { prepareSwungArms } from "../../internal/prepareSwungArms";
import { admitSnowGlide } from "./admitSnowGlide";

/*
 * Turn on the selected ski edges or use a Nordic pole and opposite ski on the
 * shared glide. Alpine skiing measures a transfer across opposing edges during
 * the turn (https://doi.org/10.1371/journal.pone.0176975). The distinct Nordic
 * stroke follows the pole and opposite ski phases of Pellegrini et al. (2020,
 * Figure 2, https://pubmed.ncbi.nlm.nih.gov/32439501/). The authored glide
 * supplies speed and stopping. The pole's own prop motion supplies its moving
 * grip.
 * Parameter context: The entered stance and the authored snow technique.
 * Returns: The fitted glide and the named edge or pole transitions.
 * When the edge change or the pole support is
 * infeasible.
 */
export function planSnowGlide(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurfaceSnowGlide>,
): IAutoMovieMotionHumanAuthoring.IPrepare {
  const params: IAutoMovieMotionHumanSurfaceSnowGlide = context.params;
  if (params.type === "alpine")
    admitSnowGlide(params.duration, params.edgeTransfer);

  const base: IAutoMovieMotionHumanActionPlan = prepareHumanSurfaceGlide(context);
  if (params.type === "plain") return unaccompanied(base);
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  if (params.type === "alpine") {
    const transfer: IAutoMovieMotionHumanSurface.ISkiEdgeTransfer =
      params.edgeTransfer;
    const recovery: number = base.end - transfer.time;
    const preparePivots = (
      edge: IAutoMovieMotionHumanSurface.IBladeEdge,
    ): IPivots => ({
      left: preparePivotSurfaceFoot(edge.pivots.left, FORWARD),
      right: preparePivotSurfaceFoot(edge.pivots.right, FORWARD),
    });
    const firstPivots: IPivots = preparePivots(transfer.first);
    const nextPivots: IPivots = preparePivots(transfer.next);
    return unaccompanied({
      ...base,
      events: [
        ...base.events,
        { name: "edgeChange", time: transfer.time },
      ].sort(byShare),
      posture: (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
        const posture: IAutoMovieMotionHumanPosture =
          base.posture(t, projection, evaluation);
        const first: boolean = t < transfer.time;
        const edge: IAutoMovieMotionHumanSurface.IBladeEdge = first
          ? transfer.first
          : transfer.next;
        const pivot: IPivots = first ? firstPivots : nextPivots;
        const ratio: number = first
          ? t / transfer.time
          : (t - transfer.time) / recovery;
        const weight: number = share(2 * ratio) * (1 - share(2 * ratio - 1));
        const twist: number =
          transfer.counter * weight * Math.sign(edge.degrees);
        const chest: readonly [number, number, number] = posture.joints
          .chest ?? [0, 0, 0];
        return {
          ...posture,
          joints: {
            ...posture.joints,
            chest: [chest[0], chest[1], chest[2] - twist],
          },
          limbs: {
            ...posture.limbs,
            leftLeg: pivot.left(posture.limbs.leftLeg!, edge.degrees * weight),
            rightLeg: pivot.right(
              posture.limbs.rightLeg!,
              edge.degrees * weight,
            ),
          },
        };
      },
    });
  }
  const stroke: IAutoMovieMotionHumanSurface.INordicStroke = params.nordic;
  const { start, end }: typeof stroke.window = stroke.window;
  AutoMovieMotionHumanRefusal.Bound.within(
    "nordic.window.start",
    start,
    0,
    base.end,
    "s",
    "both",
  );
  AutoMovieMotionHumanRefusal.Bound.within(
    "nordic.window.end",
    end,
    start,
    base.end,
    "s",
    "both",
  );
  AutoMovieMotionHumanRefusal.Bound.within(
    "nordic.kick",
    stroke.kick,
    0,
    context.body.measure.shank,
    "m",
    "minimum",
  );
  const pole: IAutoMovieMotionHumanPropReader = context.prop(stroke.on);
  if (!Object.hasOwn(pole.prop.points, stroke.grip) && pole.prop.point === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "nordic.grip",
      value: stroke.grip,
      feasible: {
        kind: "alternatives",
        values: Object.keys(pole.prop.points),
      },
      reason: `${stroke.on} has no point named ${stroke.grip}`,
      fix: "name one of the pole's grip points",
    });
  // The opposite ski kicks.
  const kicksRight: boolean = stroke.hand === "left";
  const duration: number = base.end;
  const holding: number = end - start;
  const recovery: number = duration - end;

  // The glide's clock with the pole's catch and release as instants: the
  // glide to the catch, the pole phase to the release, the recovery to the
  // end. A catch at the start or a release at the end names that end.
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        ...(start > 0
          ? [{ name: "glide", length: start, fixed: true, event: false }]
          : []),
        { name: "poleCatch", length: holding, fixed: true },
        ...(end < duration
          ? [{ name: "poleRelease", length: recovery, fixed: true }]
          : []),
      ],
      ...(end < duration ? {} : { names: { end: "poleRelease" } }),
    });

  // The glide with the opposite ski's kick through the pole phase.
  const kicked: IAutoMovieMotionHumanActionPlan = {
    ...base,
    posture: (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = base.posture(
        t,
        projection,
        evaluation,
      );
      const foot: IAutoMovieHumanLimbGoal | undefined = kicksRight
        ? posture.limbs.rightLeg
        : posture.limbs.leftLeg;
      if (foot === undefined) return posture;
      const amount: number = holding === 0
        ? 0
        : share((t - start) / holding) *
          (recovery === 0 ? 1 : 1 - share((t - end) / recovery));
      const kick: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        foot.rotation!,
        {
          x: 0,
          y: 0,
          z: -stroke.kick * amount,
        },
      );
      const moved: IAutoMovieHumanLimbGoal = {
        ...foot,
        point: AutoMovieEngineVector3.add(foot.point, kick),
        bend: AutoMovieEngineVector3.add(foot.bend, kick),
      };
      return {
        ...posture,
        limbs: {
          ...posture.limbs,
          ...(kicksRight ? { rightLeg: moved } : { leftLeg: moved }),
        },
      };
    },
  };

  // The pole hand leaves its rest at the start, takes the pole's grip by the
  // catch and rides it as the pole moves (`AutoMovieMotionHumanGrip.on`, one
  // planned arm over the stroke), lets go at the release and is back by the
  // end; the grip's contact window is the grip owner's.
  const riding: IAutoMovieMotionHumanPreparedPart = prepareBase(kicked, [
    kicksRight ? "right" : "left",
  ]);
  return {
    phases,
    base: riding,
    parts: [
      AutoMovieMotionHumanGrip.on(context, {
        phases,
        target: { type: "site", entity: stroke.on, site: stroke.grip },
        side: stroke.hand,
        start: "start",
        time: "poleCatch",
        take: false,
        beneath: riding,
        ...(end < duration
          ? { release: "poleRelease", back: "end" }
          : {}),
      }),
    ],
  };

  function unaccompanied(
    plan: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanAuthoring.IPrepare {
    return {
      phases: AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "traverse", length: plan.end, fixed: true, event: false },
        ],
      }),
      base: prepareBase(plan),
      parts: [],
    };
  }

  function prepareBase(
    plan: IAutoMovieMotionHumanActionPlan,
    sides?: readonly AutoMovieHumanSide[],
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanPlan(
      planHumanAction(prepareSwungArms(plan, context.body, sides), context),
    );
  }
}
/*
 * One edge's pivot of each ski, prepared for the goal and the cant it turns by.
 */
interface IPivots {
  left: (goal: IAutoMovieHumanLimbGoal, degrees: number) => IAutoMovieHumanLimbGoal;
  right: (goal: IAutoMovieHumanLimbGoal, degrees: number) => IAutoMovieHumanLimbGoal;
}

/*
 * The ski's local forward axis.
 */
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
 * Emit simultaneous support events in chronological order.
 */
function byShare(
  left: IAutoMovieMotionEvent,
  right: IAutoMovieMotionEvent,
): number {
  return left.time - right.time;
}
