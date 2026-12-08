import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSlot } from "../../authoring/AutoMovieMotionHumanSlot";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { prepareHumanGripFixedHingeDriveProfile } from "../prepared-tracks/prepareHumanGripFixedHingeDriveProfile";
import { prepareHumanStopScalarCurve } from "../prepared-tracks/prepareHumanStopScalarCurve";
import { ORIGIN } from "../reference-frames/ORIGIN";
import { UP } from "../reference-frames/UP";
import type { IDriven } from "./IDriven";
import { articulation as articulationInternal } from "./articulation";
import { mechanismAmount } from "./mechanismAmount";
import { ordered } from "./ordered";
import { ranged } from "./ranged";

/**
 * A gripping hand that drives a mechanism: pressed along the target's +Y,
 * turned about it, slid along it, or swung about a hinge line; and, when the
 * target resolves to a joint, that joint's travel on `profile`
 * (`IAutoMovieMotionDrive`), the hand holding the moving site.
 */
export function gripDrive<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IDrive<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const duration: number = props.phases.end;
  const side: AutoMovieHumanSide = props.effector.side;
  const start: number =
    props.start === undefined ? 0 : props.phases.time(props.start);
  const held: number = props.phases.time(props.time);
  const end: number =
    props.holdEnd === undefined ? duration : props.phases.time(props.holdEnd);
  const back: number | undefined =
    props.end === undefined ? undefined : props.phases.time(props.end);
  ordered("at", start, held, false);
  ordered("until", held, end, true);
  if (back !== undefined) ordered("to", end, back, true);
  if (props.profile !== undefined)
    return prepareHumanGripFixedHingeDriveProfile(context, props, {
      profile: props.profile,
      start,
      held,
      end,
      back,
      duration,
    });
  const driven: IDriven | undefined = articulationInternal(context, props);
  if (
    driven === undefined &&
    (props.mechanism.type === "swing" ||
      (props.mechanism.type === "turn" && props.target.type !== "world"))
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: props.mechanism.type === "swing" ? "mechanism.hinge" : "target",
      value: props.target,
      reason: "the angular drive has no supported hinge or turn frame",
      fix: "name the moving site of the prop's articulation, or a world frame for a free turn",
    });
  const amount: number = mechanismAmount(props.mechanism, driven);
  if (driven !== undefined) ranged(driven, amount);
  if (
    driven === undefined &&
    props.mechanism.type === "turn" &&
    Math.abs(amount) >= 180
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "mechanism.angle",
      value: amount,
      feasible: { kind: "range", minimum: -180, maximum: 180, unit: "deg", open: "both" },
      reason: "a free turn follows the shorter arc between its keyed poses",
      fix: "give the turn less than half a revolution",
    });
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: props.effector,
    target: props.target,
  };
  // A driven site carries the hand. A free mechanism moves or turns the
  // hand's final goal in the target's frame.
  const stages: IAutoMovieMotionHumanReach.IStage<Instant>[] =
    driven !== undefined
      ? [
          {
            type: "goal",
            goal: { ...goal, track: "live" },
            start: props.time,
            ...(props.holdEnd === undefined ? {} : { end: props.holdEnd }),
          },
        ]
      : [
          { type: "goal", goal, start: props.time },
          {
            type: "goal",
            goal: {
              ...goal,
              target: {
                type: "offset",
                of: props.target,
                transform: {
                  position:
                    props.mechanism.type === "press"
                      ? { x: 0, y: -amount, z: 0 }
                      : props.mechanism.type === "slide"
                        ? { x: amount, y: 0, z: 0 }
                        : ORIGIN.position,
                  rotation:
                    props.mechanism.type === "turn"
                      ? AutoMovieEngineQuaternion.prepareAxisAngle(UP)(amount)
                      : ORIGIN.rotation,
                },
              },
            },
            start: props.holdEnd ?? ("end" as Instant),
          },
        ];
  const released: boolean = back !== undefined && props.holdEnd !== undefined;
  const gripTarget: IAutoMovieMotionFrameTargetSite | undefined =
    props.target.type === "site" &&
    (props.effector.surface ?? "palm") === "grip"
      ? props.target
      : undefined;
  const gripping: readonly IAutoMovieMotionHumanPreparedPart[] =
    gripTarget !== undefined
      ? [
          AutoMovieMotionHumanHand.close(context, {
            phases: props.phases,
            side,
            target: gripTarget,
            start: props.time,
            ...(released ? { end: props.holdEnd } : {}),
          }),
          AutoMovieMotionHumanSlot.claim(context, {
            phases: props.phases,
            entity: gripTarget.entity ?? context.subject,
            site: gripTarget.site,
            role: "grip",
            side,
            start: props.time,
            end: released ? props.holdEnd! : "after",
          }),
        ]
      : [];
  return joinHumanParts([
    AutoMovieMotionHumanReach.arm(context, {
      phases: props.phases,
      side,
      stages,
      ...(props.start === undefined ? {} : { start: props.start }),
      ...(props.end === undefined ? {} : { back: props.end }),
    }),
    ...gripping,
    prepareHumanPart({
      contacts:
        driven !== undefined && gripTarget !== undefined
          ? [
              {
                part: `${side}Hand`,
                kind: "grip",
                start: held / duration,
                end: end / duration,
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
        { name: "drive", time: held },
        { name: "driven", time: end },
      ],
      drives:
        driven === undefined
          ? []
          : [
              {
                prop: driven.prop,
                articulation: driven.articulation,
                // The travel from where the articulation rests as the
                // action enters, on a minimum-jerk move between two stops
                // (Flash and Hogan 1985), held at its end after.
                travel: prepareHumanStopScalarCurve(
                  { type: "stop", time: held, value: driven.base },
                  { type: "stop", time: end, value: driven.base + amount },
                ),
              },
            ],
    }),
  ]);
}
