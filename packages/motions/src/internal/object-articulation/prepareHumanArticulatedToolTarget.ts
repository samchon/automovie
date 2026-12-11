import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineAffordanceValidation,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedDrive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { KINDS } from "../object-affordances/operation/operate-drive/KINDS";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { createHumanRangeRefusal } from "../human-refusal-diagnostics/createHumanRangeRefusal";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareHumanStopScalarCurve } from "../prepared-tracks/prepareHumanStopScalarCurve";
import { prepareHumanFrameScopeOther } from "../reference-frames/prepareHumanFrameScopeOther";
import { prepareHumanObjectAffordance } from "./prepareHumanObjectAffordance";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/** Bind one receiver's material site to the curve published for its hinge. */
export function prepareHumanArticulatedToolTarget(
  context: IAutoMovieMotionHumanActionContext,
  { target, start, end, angle }: IArticulatedToolTarget,
): IAutoMovieResult<IPreparedArticulatedToolTarget, IAutoMovieMotionError, null> {
  const receiver: IAutoMovieMotionHumanPropReader = context.prop(target.entity);
  const sites: readonly IAutoMovieAffordance[] = receiver.prop.affordances ?? [];
  const { rest, articulated } = prepareHumanObjectAffordance(receiver.prop, target.site);
  const joint: IAutoMovieAffordance | undefined = sites.find(({ id }) => id === rest?.rides);
  if (
    joint === undefined ||
    (!KINDS.hinge.includes(joint.kind) && !KINDS.knob.includes(joint.kind)) ||
    joint.follows !== undefined ||
    articulated === undefined
  )
    return refuseHumanMotion({
      kind: "affordance",
      axis: "target.site",
      value: target.site,
      reason: `${target.entity}.${target.site} needs to ride an independent angular joint`,
      fix: "name the material contact on the joint the tool turns",
    }, context.offset + start);
  const state: Readonly<Record<string, number>> = receiver.state?.(context.offset + start) ?? {};
  const base: number | null = AutoMovieEngineAffordanceArticulation.travel(sites, state, joint.id);
  if (base === null)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "target.site",
      value: target.site,
      reason: `${joint.id} has no admitted angular travel`,
      fix: "use a joint whose current state is inside its declared limits",
    }, context.offset + start);
  const { minimum, maximum }: ReturnType<typeof AutoMovieEngineAffordanceValidation.affordanceTravelRange> =
    AutoMovieEngineAffordanceValidation.affordanceTravelRange(joint);
  const targetTravel: number = base + angle;
  // The mechanism interpolates a bounded angular difference even when it has
  // no stops. Its two authored keys must describe an actual turn.
  if (!(targetTravel > -Infinity && targetTravel < Infinity))
    return createHumanRangeRefusal("angle", targetTravel, {
      kind: "range", minimum: null, maximum: null, open: "both", unit: "deg",
    }, (finding) => refuseHumanMotion(finding, context.offset + end));
  const finish: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange("angle", targetTravel, {
    kind: "range", minimum: minimum ?? null, maximum: maximum ?? null, unit: "deg",
  });
  if (!finish.success) return finish;
  const travel: IAutoMovieMotionHumanPreparedCurve = prepareHumanStopScalarCurve(
    { type: "stop", time: start, value: base },
    { type: "stop", time: end, value: finish.value },
  );
  const valueAt: (seconds: number) => number = prepareReadPreparedScalar(travel);
  const articulation: string = joint.id;
  const otherState: Readonly<Record<string, number>> = Object.fromEntries(
    Object.entries(state).filter(([id]) =>
      AutoMovieEngineAffordanceArticulation.leader(sites, id) !== articulation,
    ),
  );
  const place: (film: number) => IAutoMovieRigidTransform = (film) => {
    const at: IAutoMovieAffordance | undefined = articulated({
      ...otherState,
      [articulation]: valueAt(film - context.offset),
    });
    if (at === undefined)
      throw createHumanMotionAbort({
        kind: "affordance",
        axis: "target.site",
        value: target.site,
        reason: "the posed joint does not supply its mating contact",
        fix: "keep the named contact on the articulated model",
      });
    return AutoMovieEngineRigidTransform.prepareCompose(receiver.frame(film))({
      position: at.frame.translation,
      rotation: at.frame.rotation,
    });
  };
  const reader: IAutoMovieMotionHumanPropReader = {
    ...receiver,
    // The forecast supplants the single site the tool reads while fitting.
    prepareSites: undefined,
    prepareSite: (site) => site === target.site
      ? place
      : prepareHumanFrameScopeOther(context, target.entity, 0).site(site),
    restsThrough: (film) => film <= context.offset + start && (receiver.restsThrough?.(film) ?? false),
  };
  const value: IPreparedArticulatedToolTarget = {
    drive: { prop: target.entity, articulation, travel },
    posed: {
      ...context,
      prop: (name) => name === target.entity ? reader : context.prop(name),
    },
  };
  return { success: true, value };
}

/** The target site, clock and travel of an articulated tool. */
interface IArticulatedToolTarget {
  target: Required<IAutoMovieMotionFrameTargetSite>;
  start: number;
  end: number;
  angle: number;
}

/** The tool drive and the context carrying its posed target. */
interface IPreparedArticulatedToolTarget {
  drive: IAutoMovieMotionHumanPreparedDrive;
  posed: IAutoMovieMotionHumanActionContext;
}
