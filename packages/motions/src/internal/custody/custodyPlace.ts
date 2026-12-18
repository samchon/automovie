import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieResult,
  IAutoMovieTransform,
} from "@automovie/interface";

import { handShape } from "../hand/handShape";
import { extendHumanAuthoringContext } from "../part-composition/extendHumanAuthoringContext";
import { reachPrepareArm } from "../reach/reachPrepareArm";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { readMotionHumanHeld } from "../compose/readMotionHumanHeld";
import { gripOn } from "../grip/gripOn";
import { readHumanHeldPoint } from "../held-prop/readHumanHeldPoint";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { admitCustodyRest } from "../prop-custody/admitCustodyRest";
import { custodySiteExtent } from "../prop-custody/custodySiteExtent";
import { humanCustodyFrame } from "../prop-custody/humanCustodyFrame";
import { humanCustodyGrip } from "../prop-custody/humanCustodyGrip";
import { prepareHumanCustodyPlaced } from "../prop-custody/prepareHumanCustodyPlaced";
import { defaulted } from "./defaulted";

/**
 * Set a held prop at a rest, wear or mount destination and release it.
 */
export function custodyPlace<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IPlace<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const grip: ReturnType<typeof readMotionHumanHeld> = readMotionHumanHeld(
    context,
    props.side,
    props.prop,
  );
  if (!grip.success) return grip;
  const held: NonNullable<typeof grip.value> = grip.value;
  if (props.bond !== undefined && props.target.type !== "wear")
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "bond",
      value: props.target.type,
      feasible: { kind: "alternatives", values: ["wear"] },
      reason: "only a worn prop keeps a tie after it is placed",
      fix: "wear the prop to tie it, or drop the bond",
    }]);
  if ((props.setback !== undefined && typeof props.setback !== "number") ||
      (props.retreat !== undefined && typeof props.retreat !== "number")) {
    const axis: "setback" | "retreat" =
      typeof props.setback === "object" ? "setback" : "retreat";
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis,
      value: props[axis],
      reason: "the placement path needs a resolved distance",
      fix: "give the distance in metres",
    }]);
  }
  const read: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.setback === undefined
      ? defaulted(context, "place.setback")
      : undefined;
  const laid: boolean =
    props.target.type === "wear" && props.target.offset === undefined;
  const wearable: IAutoMovieMotionHumanProp | undefined =
    read !== undefined && laid && props.via === "wear" && props.approach === undefined
      ? context.prop(props.prop).prop
      : undefined;
  const socket: IAutoMovieTransform | undefined = wearable?.affordances?.find(
    (affordance: IAutoMovieAffordance): boolean => affordance.id === "wear",
  )?.frame;
  const clearance: number = wearable !== undefined && socket !== undefined
    ? custodySiteExtent(wearable, socket, "above")
    : 0;
  const setback: number = props.setback ?? Math.max(read!.value, clearance);
  const bearing: ReturnType<ReturnType<typeof readHumanHeldPoint>> | undefined = laid && props.freedom === undefined && props.via !== undefined
    ? readHumanHeldPoint(held)(
        props.via,
        context.offset + props.phases.time(props.time),
      )
    : undefined;
  if (bearing !== undefined && !bearing.success) return bearing;
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: {
      type: "held",
      prop: props.prop,
      ...(props.via === undefined ? {} : { site: props.via }),
    },
    target: humanCustodyFrame(props.target),
    align: laid ? "contact" : "frame",
    ...(props.approach === undefined ? {} : { approach: props.approach }),
    setback,
    retreat: props.retreat ?? setback,
    track: "frozen",
    ...(props.freedom === "preferred"
      ? {}
      : props.freedom !== undefined
        ? { freedom: props.freedom }
        : laid
          ? {
              // The laid site's +Y goes into the surface it is laid on, in
              // the hand's frame, the axis its turn on the surface frees.
              freedom: {
                type: "slab",
                normal:
                  bearing?.value.direction ?? AutoMovieCoreQuaternion.rotateVector(
                        held.frame.rotation,
                        { x: 0, y: 1, z: 0 },
                      ),
              },
            }
          : {}),
  };
  const release: Instant = props.holdEnd ?? props.time;
  const end: number = props.phases.time(release);
  const support = props.support;
  const supportRelease: Instant = support?.end ?? release;
  if (
    support !== undefined &&
    (support.side === props.side || props.phases.time(supportRelease) > end)
  )
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "support",
      value: support,
      reason: "placement needs a different supporting hand that releases by the transfer",
      fix: "give the free hand and have it open by the placement's release",
    }], end);
  const motionEnd: number = props.phases.end;
  const rest: boolean = props.target.type === "rest";
  if (rest && props.attitude !== undefined && props.attitude < 0)
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "attitude",
      value: props.attitude,
      feasible: { kind: "range", minimum: 0, maximum: Infinity, unit: "deg" },
      reason: "a placement attitude bound is a nonnegative angle",
      fix: "give the allowable turn in nonnegative degrees",
    }], end);
  const fixed: boolean = rest && goal.freedom?.type === "fixed";
  function fitBearing(
    pin: boolean,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    const reached: ReturnType<typeof reachPrepareArm> = reachPrepareArm(context, {
      phases: props.phases,
      side: props.side,
      stages: [
        ...(props.stages ?? []),
        {
          type: "goal",
          goal,
          start: props.time,
          end: release,
          // A fixed bearing must land on its mark without aim scatter.
          ...(fixed ? { touch: true as const } : {}),
          ...(pin ? { fixedWrist: true as const } : {}),
        },
      ],
      start: props.start,
      back: props.end,
      ...(props.recourse === undefined ? {} : { recourse: props.recourse }),
      ...(props.keep === undefined ? {} : { keep: props.keep }),
      upright: props.upright ?? props.end,
    });
    if (!reached.success) return reached;
    const value: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
      ...reached.value.base,
      reached.value.part,
    ]);
    if (!rest) return { ...reached, value };
    const seated: ReturnType<typeof admitCustodyRest> = admitCustodyRest(
      extendHumanAuthoringContext(context, [value]),
      props,
      goal.target,
      props.phases.time(props.time),
      end,
    );
    if (!seated.success) return withContactWarnings(seated, reached);
    return withContactWarnings({ ...seated, value }, reached);
  }
  // A point fit can slide around its contact axis. Only a failed bearing
  // needs a second fit with both wrist keys fixed on the actual walking base.
  let fitted: ReturnType<typeof fitBearing> = fitBearing(false);
  if (!fitted.success && fixed && fitted.errors.some(
    (error: IAutoMovieMotionError): boolean => error.kind === "reach" && error.axis === "attitude",
  )) {
    const pinned: ReturnType<typeof fitBearing> = fitBearing(true);
    if (pinned.success) fitted = pinned;
  }
  if (!fitted.success) return fitted;
  const reach: IAutoMovieMotionHumanPreparedPart = fitted.value;
  const reachedWarnings: readonly IAutoMovieMotionError[] = fitted.warnings ??
    [];
  const placed: ReturnType<typeof prepareHumanCustodyPlaced> = prepareHumanCustodyPlaced(
    context,
    props.prop,
    props.target,
    props.bond,
    end / motionEnd,
    context.offset + end,
  );
  const placedWarnings: readonly IAutoMovieMotionError[] = [
    ...reachedWarnings,
    ...(placed.warnings ?? []),
  ];
  if (!placed.success) return reachedWarnings.length === 0
    ? placed
    : { ...placed, warnings: placedWarnings };
  const supporting: ReturnType<typeof gripOn> | undefined = support === undefined
    ? undefined
    : gripOn(
        extendHumanAuthoringContext(context, [reach]),
        {
          phases: props.phases,
          side: support.side,
          target: { type: "site", entity: props.prop, site: support.site },
          freedom: support.freedom,
          time: support.start ?? props.time,
          release: supportRelease,
          back: props.end,
        },
      );
  const warnings: readonly IAutoMovieMotionError[] = [
    ...placedWarnings,
    ...(supporting?.warnings ?? []),
  ];
  const findings: { warnings?: typeof warnings } = warnings.length === 0
    ? {}
    : { warnings };
  if (supporting?.success === false) return { ...supporting, ...findings };
  const shaped: ReturnType<typeof handShape> =
    handShape(context, {
      phases: props.phases,
      side: props.side,
      shape: "relaxed",
      start: release,
      end: props.end,
    });
  if (!shaped.success) return withContactWarnings(shaped, findings);
  const value: ReturnType<typeof joinHumanParts> = joinHumanParts([
    reach,
    ...(supporting === undefined ? [] : [supporting.value]),
    shaped.value,
    prepareHumanPart({
      contacts: [humanCustodyGrip(held.side, props.prop, 0, end / motionEnd)],
      defaults: read === undefined ? [] : [read.use],
      ...placed.value,
    }),
  ]);
  return withContactWarnings({ ...shaped, value }, findings);
}
