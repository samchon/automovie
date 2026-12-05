import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBearing, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionHumanContactWindow, IAutoMovieMotionHumanEffector, IAutoMovieMotionHumanEntryState, IAutoMovieMotionHumanEffectorGoal, AutoMovieHumanSide, IAutoMovieMotionFrameTargetSite } from "@automovie/interface";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

import { bearingLoad } from "./bearingLoad";
import { windowPart } from "./windowPart";
import { holdingSide } from "./holdingSide";
import { siteOf } from "./siteOf";
import { windowKind } from "./windowKind";
import { supportOf } from "./supportOf";
import { roleOf } from "./roleOf";

/**
 * Put a body part on a surface and let it carry weight there over a window:
 * the sitting bones on a chair or a partner's lap, the back against a wall, a
 * forearm on a table, a knee on the floor, a hand flat on a desk, a foot on a
 * step.
 */
export function bearingBear<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBearing.IBear<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const duration: number = props.phases.end;
  const start: number = props.phases.time(props.start);
  const load: number | undefined =
    props.load === undefined
      ? undefined
      : bearingLoad(context, props.load, start);
  const end: number =
    props.end === undefined ? duration : props.phases.time(props.end);
  const part: IAutoMovieMotionHumanContactWindow["part"] = windowPart(
    context,
    props.effector,
  );
  if (props.end !== undefined && props.replaces !== undefined) {
    const released: readonly IAutoMovieMotionHumanContactWindow["part"][] =
      props.replaces.map(
        (
          effector: IAutoMovieMotionHumanEffector,
        ): IAutoMovieMotionHumanContactWindow["part"] =>
          windowPart(context, effector),
      );
    if (
      context.entry.supports.length !== 0 &&
      context.entry.supports.every(
        (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          released.includes(support.part),
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "replaces",
        value: props.replaces,
        reason:
          "the bearing ends inside the action and replaces every support, leaving the body unsupported",
        fix: "keep a support it does not replace, or let it bear past the action",
      });
  }
  // A flat palm may turn about its own normal on the surface (the hand's
  // frame, as every freedom's vectors are); a sole is held whole. A bearing
  // palm presses into its surface, so it opposes the target's +Y whatever
  // the target's type (a body place's or a surface's default would align
  // them).
  const goal: IAutoMovieMotionHumanEffectorGoal =
    props.effector.type === "hand"
      ? {
          effector: props.effector,
          target: props.target,
          align: "contact",
          freedom: {
            type: "slab",
            normal: AutoMovieEngineVector3.normalize(
              humanHandPrepareOffset(
                context.body,
                props.effector.side,
                "palm",
                "flat",
              )().normal,
            ),
          },
        }
      : { effector: props.effector, target: props.target };
  // A held prop's point is carried there by the arm that holds it.
  const arm: AutoMovieHumanSide | null =
    props.effector.type === "hand"
      ? props.effector.side
      : props.effector.type === "held"
        ? holdingSide(context, props.effector)
        : null;
  const limbs: readonly IAutoMovieMotionHumanPreparedPart[] =
    arm !== null
      ? [
          AutoMovieMotionHumanReach.arm(context, {
            phases: props.phases,
            side: arm,
            // A bearing palm lies flat on its surface; a holding hand keeps
            // its grip.
            ...(props.effector.type === "hand"
              ? { shape: "flat" as const }
              : {}),
            stages: [
              {
                type: "goal",
                goal,
                start: props.start,
                ...(props.end === undefined ? {} : { end: props.end }),
              },
            ],
            // A hand that lets go goes back to where the act holds it.
            ...(props.end === undefined ? {} : { back: "end" as Instant }),
          }),
        ]
      : props.effector.type === "foot"
        ? [
            AutoMovieMotionHumanReach.leg(context, {
              phases: props.phases,
              side: props.effector.side,
              stages: [
                {
                  type: "goal",
                  goal,
                  start: props.start,
                  ...(props.end === undefined ? {} : { end: props.end }),
                },
              ],
            }),
          ]
        : [];
  const site: IAutoMovieMotionFrameTargetSite | null = siteOf(props.target);
  // The bearing writes no channel of its own: its window is held without
  // claiming one, beside the limb's.
  return joinHumanParts([
    ...limbs,
    prepareHumanPart({
      contacts: [
        {
          part,
          kind: windowKind(props.effector),
          start: start / duration,
          end: end / duration,
          support: supportOf(context, props.target),
          ...(load === undefined ? {} : { load }),
        },
      ],
      claims:
        site === null
          ? []
          : [
              {
                entity: site.entity ?? context.subject,
                site: site.site,
                role: roleOf(props.effector),
                holder: {
                  entity: context.subject,
                  effector: part === "seat" ? "pelvis" : part,
                },
                start: start,
                end: props.end === undefined ? Infinity : end,
              },
            ],
    }),
  ]);
}
