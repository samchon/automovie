import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieMotionHumanChannel,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSurface,
  IAutoMovieMotionTarget,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanArm } from "../../../compose/internal/AutoMovieMotionHumanArm";
import { composeMotionHumanAction } from "../../../compose/internal/composeMotionHumanAction";
import { motionClock } from "../../../compose/internal/motionClock";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../../law/internal/HumanBound";
import { HumanMountRider } from "../../../lexicon/internal/HumanMountRider";
import { HumanSurfaceGlide } from "../../internal/HumanSurfaceGlide";
import { pivotSurfaceFoot } from "../../internal/pivotSurfaceFoot";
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
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.SnowGlide>,
): IAutoMovieMotionHumanActionPlan {
  const params: IAutoMovieMotionHumanSurface.SnowGlide = context.params;
  if (params.type === "alpine")
    admitSnowGlide(params.duration, params.edgeTransfer);

  const base: IAutoMovieMotionHumanActionPlan = HumanSurfaceGlide.plan(context);
  if (params.type === "plain") return base;
  if (params.type === "alpine") {
    const transfer: IAutoMovieMotionHumanSurface.ISkiEdgeTransfer =
      params.edgeTransfer;
    return {
      ...base,
      events: [
        ...base.events,
        { name: "edgeChange", share: transfer.at / base.duration },
      ].sort(byShare),
      posture: (at: number): IAutoMovieMotionHumanPosture => {
        const posture: IAutoMovieMotionHumanPosture = base.posture(at);
        const first: boolean = at <= transfer.at;
        const edge: IAutoMovieMotionHumanSurface.IBladeEdge = first
          ? transfer.first
          : transfer.next;
        const share: number = first
          ? at / transfer.at
          : (at - transfer.at) / (base.duration - transfer.at);
        const weight: number =
          AutoMovieEngineMotionSampling.minimumJerkShare(2 * share) *
          (1 - AutoMovieEngineMotionSampling.minimumJerkShare(2 * share - 1));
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
            leftLeg: pivotSurfaceFoot(
              posture.limbs.leftLeg!,
              edge.pivots.left,
              FORWARD,
              edge.degrees * weight,
            ),
            rightLeg: pivotSurfaceFoot(
              posture.limbs.rightLeg!,
              edge.pivots.right,
              FORWARD,
              edge.degrees * weight,
            ),
          },
        };
      },
    };
  }
  const stroke: IAutoMovieMotionHumanSurface.INordicStroke = params.nordic;
  const { start: catchAt, end: release }: typeof stroke.window = stroke.window;
  HumanBound.within(
    "nordic.window.start",
    catchAt,
    0,
    base.duration,
    "s",
    "both",
  );
  HumanBound.within(
    "nordic.window.end",
    release,
    catchAt,
    base.duration,
    "s",
    "both",
  );
  HumanBound.within(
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
  const leg: AutoMovieHumanLimb =
    stroke.hand === "left" ? "rightLeg" : "leftLeg";
  const duration: number = base.duration;

  // The glide's clock with the pole's catch and release as instants: the
  // glide to the catch, the pole phase to the release, the recovery to the
  // end. A catch at the start or a release at the end names that end.
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        ...(catchAt > 0
          ? [{ name: "glide", length: catchAt, fixed: true, event: false }]
          : []),
        { name: "poleCatch", length: release - catchAt, fixed: true },
        ...(release < duration
          ? [{ name: "poleRelease", length: duration - release, fixed: true }]
          : []),
      ],
      ...(release < duration ? {} : { names: { end: "poleRelease" } }),
    });

  // The glide with the opposite ski's kick through the pole phase.
  const kicked: IAutoMovieMotionHumanActionPlan = {
    ...base,
    posture: (
      at: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
      resolution?: IAutoMoviePoseResolution.ISource,
      projection?: (pose: IAutoMoviePose) => IAutoMoviePose,
    ): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = base.posture(
        at,
        channels,
        resolution,
        projection,
      );
      const foot: IAutoMovieHumanLimbGoal | undefined = posture.limbs[leg];
      if (foot === undefined) return posture;
      const amount: number =
        AutoMovieEngineMotionSampling.minimumJerkShare(
          (at - catchAt) / (release - catchAt),
        ) *
        (1 -
          AutoMovieEngineMotionSampling.minimumJerkShare(
            (at - release) / (duration - release),
          ));
      const kick: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        foot.rotation!,
        {
          x: 0,
          y: 0,
          z: -stroke.kick * amount,
        },
      );
      return {
        ...posture,
        limbs: {
          ...posture.limbs,
          [leg]: {
            ...foot,
            point: AutoMovieEngineVector3.add(foot.point, kick),
            bend: AutoMovieEngineVector3.add(foot.bend, kick),
          },
        },
      };
    },
  };

  // The pole hand leaves its rest at the start, takes the pole's grip by the
  // catch and rides it as the pole moves (`AutoMovieMotionHumanGrip.on`, one
  // planned arm over the stroke), lets go at the release and is back by the
  // end; the grip's contact window is the grip owner's.
  const acted: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanAuthoring.act(
    context,
    {
      phases,
      base: kicked,
      parts: [
        AutoMovieMotionHumanGrip.on(context, {
          phases,
          target: { type: "site", entity: stroke.on, site: stroke.grip },
          side: stroke.hand,
          from: "start",
          at: "poleCatch",
          ...(release < duration
            ? { release: "poleRelease", back: "end" }
            : {}),
        }),
      ],
    },
  );
  // The glide writes the whole body: the pole arm is its own, not a channel
  // it leaves to a carrier.
  const { channels: _arm, ...written }: IAutoMovieMotionHumanActionPlan = acted;
  void _arm;
  return written;
}
/*
 * The ski's local forward axis.
 */
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
 * The axis a handle is wrapped about: its affordance frame's local +X.
 */
const HANDLE: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/*
 * Emit simultaneous support events in chronological order.
 */
function byShare(
  left: IAutoMovieMotionEvent,
  right: IAutoMovieMotionEvent,
): number {
  return left.share - right.share;
}
