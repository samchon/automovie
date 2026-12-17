import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { handClose } from "../hand/handClose";
import { prepareHumanSlotClaim } from "../human-slot/prepareHumanSlotClaim";
import { reachPrepareArm } from "../reach/reachPrepareArm";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareHumanGripFixedHingeDriveProfile } from "../prepared-tracks/prepareHumanGripFixedHingeDriveProfile";
import { prepareHumanStopScalarCurve } from "../prepared-tracks/prepareHumanStopScalarCurve";
import type { IDriven } from "./IDriven";
import { admitDriveOrder } from "./admitDriveOrder";
import { articulation as articulationInternal } from "./articulation";
import { mechanismAmount } from "./mechanismAmount";
import { prepareMechanismSite } from "./prepareMechanismSite";
import { ranged } from "./ranged";

/**
 * Work a mechanism with a hand: reach the part, hold it, move it and let go.
 *
 * The part moves from `driveStart` to `holdEnd` on a minimum-jerk stroke
 * between two stops (Flash and Hogan 1985). The hand holds the part's own site
 * all the way, so the hand and the drive follow one curve.
 */
export function prepareGripDrive<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IDrive<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const duration: number = props.phases.end;
  const side: AutoMovieHumanSide = props.effector.side;
  const start: number =
    props.start === undefined ? 0 : props.phases.time(props.start);
  const held: number = props.phases.time(props.time);
  const drive: number =
    props.driveStart === undefined ? held : props.phases.time(props.driveStart);
  const end: number =
    props.holdEnd === undefined ? duration : props.phases.time(props.holdEnd);
  const release: number =
    props.release === undefined ? end : props.phases.time(props.release);
  const back: number | undefined =
    props.end === undefined ? undefined : props.phases.time(props.end);
  const errors: readonly IAutoMovieMotionError[] = [
    admitDriveOrder("time", start, held, false, context.offset + held),
    admitDriveOrder("driveStart", held, drive, false, context.offset + drive),
    admitDriveOrder("holdEnd", drive, end, true, context.offset + end),
    admitDriveOrder("release", end, release, false, context.offset + release),
    ...(back === undefined
      ? []
      : [admitDriveOrder("end", release, back, true, context.offset + back)]),
  ].flatMap((order: ReturnType<typeof admitDriveOrder>) =>
    order.success ? [] : order.errors,
  );
  if (errors.length !== 0) return { success: false, value: null, errors };
  if (props.profile !== undefined)
    return prepareHumanGripFixedHingeDriveProfile(context, props, {
      profile: props.profile,
      start,
      held,
      end,
      back,
      duration,
    });
  const articulated: ReturnType<typeof articulationInternal> = articulationInternal(
    context,
    props,
  );
  if (!articulated.success) return articulated;
  const driven: IDriven | undefined = articulated.value;
  if (
    driven === undefined &&
    ((props.mechanism.type === "swing" && props.mechanism.hinge === undefined) ||
      (props.mechanism.type === "turn" && props.target.type === "site"))
  )
    return refuseHumanMotion({
      kind: "affordance",
      axis: props.mechanism.type === "swing" ? "mechanism.hinge" : "target",
      value: props.target,
      reason: "the angular drive has no supported hinge or turn frame",
      fix: "name the moving site of the prop's articulation, or a frame of its own for a free turn",
    }, context.offset + drive);
  const measured: ReturnType<typeof mechanismAmount> = mechanismAmount(
    context,
    props,
    driven,
    drive,
  );
  if (!measured.success) return measured;
  const amount: number = measured.value.amount;
  const travel: ReturnType<typeof ranged> | undefined = driven === undefined
    ? undefined
    : ranged(driven, amount, context.offset + end);
  if (travel?.success === false) return travel;
  const base: number = driven?.base ?? 0;
  const stroke: IAutoMovieMotionHumanPreparedCurve = prepareHumanStopScalarCurve(
    { type: "stop", time: drive, value: base },
    { type: "stop", time: end, value: base + amount },
  );
  const read: (time: number) => number = prepareReadPreparedScalar(stroke);
  const site: ReturnType<typeof prepareMechanismSite> = prepareMechanismSite(
    context,
    props,
    driven,
    drive,
    (time: number): number => read(Math.min(end, Math.max(drive, time))) - base,
  );
  if (!site.success) return site;
  const released: Instant | undefined = props.release ?? props.holdEnd;
  const gripTarget: IAutoMovieMotionFrameTargetSite | undefined =
    props.target.type === "site" &&
    (props.effector.surface ?? "palm") === "grip"
      ? props.target
      : undefined;
  const reached: ReturnType<typeof reachPrepareArm> = reachPrepareArm(
    site.value.context,
    {
      phases: props.phases,
      side,
      stages: [
        {
          type: "goal",
          goal: {
            effector: props.effector,
            target: site.value.target,
            track: "live",
            // The part moves as the stroke is planned, with nothing to react to.
            delay: 0,
          },
          start: props.time,
          ...(released === undefined ? {} : { end: released }),
          // The hand takes the part itself, so it draws no endpoint scatter.
          touch: true,
        },
      ],
      ...(props.start === undefined ? {} : { start: props.start }),
      ...(props.end === undefined ? {} : { back: props.end }),
      // A grip on a part with no solid to close on shows a closed hand.
      ...(props.effector.surface === "grip" && gripTarget === undefined
        ? { shape: "fist" as const }
        : {}),
    },
  );
  if (!reached.success) return reached;
  const lets: Instant | undefined = back === undefined ? undefined : released;
  const closure: ReturnType<typeof handClose<Instant>> | undefined =
    gripTarget === undefined
      ? undefined
      : handClose(context, {
          phases: props.phases,
          side,
          target: gripTarget,
          start: props.time,
          ...(lets === undefined ? {} : { end: lets }),
        });
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(articulated.warnings ?? []),
    ...(measured.warnings ?? []),
    ...(site.warnings ?? []),
    ...(reached.warnings ?? []),
    ...(closure?.warnings ?? []),
  ];
  const metadata: Pick<typeof reached, "warnings"> = warnings.length === 0
    ? {}
    : { warnings };
  if (closure?.success === false) return { ...closure, ...metadata };
  const gripping: readonly IAutoMovieMotionHumanPreparedPart[] =
    closure !== undefined && gripTarget !== undefined
      ? [
          closure.value,
          prepareHumanSlotClaim(context, {
            phases: props.phases,
            entity: gripTarget.entity ?? context.subject,
            site: gripTarget.site,
            role: "grip",
            side,
            start: props.time,
            end: lets ?? "after",
          }),
        ]
      : [];
  const value: ReturnType<typeof joinHumanParts> = joinHumanParts([
    ...reached.value.base,
    reached.value.part,
    ...gripping,
    prepareHumanPart({
      contacts:
        driven !== undefined && gripTarget !== undefined
          ? [
              {
                part: `${side}Hand`,
                kind: "grip",
                start: held / duration,
                end: release / duration,
                support: {
                  kind: "prop",
                  subject: driven.prop,
                  point: gripTarget.site,
                  carries: false,
                },
              },
            ]
          : [],
      events: [
        { name: "drive", time: drive },
        { name: "driven", time: end },
      ],
      defaults: measured.value.defaults,
      drives:
        driven === undefined
          ? []
          : [
              {
                prop: driven.prop,
                articulation: driven.articulation,
                travel: stroke,
              },
            ],
    }),
  ]);
  return { ...reached, value, ...metadata };
}
