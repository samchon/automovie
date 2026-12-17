import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanMeeting } from "../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { compileMotionFoundation } from "../motion-compiler/composition/compileMotionFoundation";
import { prepareHumanOperand } from "../motion-compiler/composition/prepareHumanOperand";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { HumanKissInstant } from "./HumanKissInstant";

/**
 * A shared hand kiss: the presenter's hand and the kisser's mouth meet on the
 * meeting's frame at its second.
 */
export function prepareHumanKissHand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
  hold: number,
  turn: number,
): IAutoMovieResult<
  IAutoMovieMotionHumanAuthoring.IPrepareResult & Pick<IAutoMovieMotionHumanAuthoring.IPrepare, "phases">,
  IAutoMovieMotionError,
  null
> {
  const p: IAutoMovieMotionHumanKiss.IParams = context.params;
  const side: AutoMovieHumanSide | undefined =
    p.region === "handBackLeft"
      ? "left"
      : p.region === "handBackRight"
        ? "right"
        : undefined;
  if (side === undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "region",
      value: p.region,
      feasible: {
        kind: "alternatives",
        values: ["handBackLeft", "handBackRight"],
      },
      reason: "a hand kiss role presents or kisses the named back of a hand",
      fix: "name the hand the participants share",
    }, context.offset);
  const kisses: boolean = p.handRole === "kisser";
  const met: ReturnType<typeof AutoMovieMotionHumanMeeting.share> =
    AutoMovieMotionHumanMeeting.share(context, {
      kind: "kissHand",
      roles: [
        { name: "kisser", subject: kisses ? context.subject : p.partner, side },
        {
          name: "presenter",
          subject: kisses ? p.partner : context.subject,
          side,
        },
      ],
      hold,
    });
  if (!met.success) return met;
  const meeting: IAutoMovieMotionHumanMeeting.IShared = met.value;
  const role: IAutoMovieMotionHumanKiss.HandRole = p.handRole!;
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: meeting.frames[role]!,
  };
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"approach" | "contact" | "part", "ready" | "relax">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "approach", length: meeting.time, fixed: true, event: false },
        {
          name: "contact",
          length: AutoMovieMotionHumanMeeting.dwell(meeting),
          still: true,
          fixed: true,
        },
        { name: "part", length: meeting.time, fixed: true },
      ],
      names: { contact: "ready", part: "relax" },
    });
  if (!clock.success) return withContactWarnings(clock, met);
  const phases: IAutoMovieMotionHumanPhases<HumanKissInstant> = clock.value;
  return withContactWarnings(
    {
      success: true,
      value: {
        phases,
        base: compileMotionFoundation("entered")(context, phases),
        decisive: "contact",
        parts: [
          kisses
            ? prepareHumanOperand(
                context,
                phases,
                "trunkHead",
                {
                  type: "trunkHead",
                  props: {
                    goal: {
                      effector: { type: "head", point: "mouth" },
                      target,
                      align: "contact",
                    },
                    start: "start",
                    time: "contact",
                    holdEnd: "part",
                    end: "end",
                    lean: true,
                    ...(turn === 0 ? {} : { turn }),
                  },
                },
                0,
              )
            : prepareHumanOperand(
                context,
                phases,
                "reachArm",
                {
                  type: "reachArm",
                  props: {
                    side,
                    stages: [
                      {
                        type: "goal",
                        goal: {
                          effector: { type: "hand", side, surface: "handBack" },
                          target,
                          align: "frame",
                        },
                        start: "contact",
                        end: "part",
                        touch: true,
                      },
                    ],
                    back: "end",
                    shape: "flat",
                  },
                },
                0,
              ),
        ],
      },
    },
    met,
    clock,
  );
}
