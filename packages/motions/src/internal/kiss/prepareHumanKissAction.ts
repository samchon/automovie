import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanEffectorGoal,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanMeeting } from "../../authoring/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_KISS_INTERRUPTS } from "./HUMAN_KISS_INTERRUPTS";
import { HUMAN_KISS_HOLD } from "./HUMAN_KISS_HOLD";
import { HUMAN_KISS_TURN } from "./HUMAN_KISS_TURN";
import { kissRegionRefusal } from "./kissRegionRefusal";

/**
 * Prepare the kiss's entered base, arm or head track, and phases.
 *
 * A kiss while standing or seated: the lips brought to a partner's region (a
 * cheek, the forehead, the crown, the lips, the back of a hand) by a lean from
 * the hips and the spine and neck (`AutoMovieMotionHumanTrunk.head`, the mouth
 * on the region, read where the partner is), the head turned `TURN` degrees for
 * a cheek or the lips so the noses stay clear: to the right unless `side` says
 * otherwise (Guntürkün 2003 observed a two-to-one rightward bias, which
 * Sedgewick et al. 2019 did not find, so the side is a parameter). The mouth
 * goes over the free-space transport of its travel, stays `HOLD` and comes
 * back over the same transport. When the lean, the spine and the neck leave
 * the mouth short, the knees sink for a region below it or the heels rise for
 * one above it, by the least amount that closes the miss; a region none of
 * these brings the mouth to is refused on `region`, with the head command's
 * miss as its reason.
 *
 * A shared hand kiss (`handRole`) is a meeting (`AutoMovieMotionHumanMeeting`,
 * kind `kissHand`): the presenter's hand comes to the meeting's frame, back up,
 * and the kisser's mouth to the same frame at the same second.
 *
 * Events: `contact` when the lips arrive, `part` when they leave.
 */
export function prepareHumanKissAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
): IAutoMovieMotionHumanAuthoring.IPrepare {
  return { ...act(context), interrupts: HUMAN_KISS_INTERRUPTS };
}

/**
 * The kiss's act.
 * Parameter context: The partner, the region, the role, the side and the hold.
 * Returns: The act.
 * As the head command leaves the region out of reach, refused on `region`, or
 * a hand kiss role names a region other than the back of a hand.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
): IAutoMovieMotionHumanAuthoring.IPrepare {
  const p: IAutoMovieMotionHumanKiss.IParams = context.params;
  const hold: number = p.hold ?? HUMAN_KISS_HOLD;
  const turn: number = TURNED.includes(p.region)
    ? p.side === "left"
      ? HUMAN_KISS_TURN
      : -HUMAN_KISS_TURN
    : 0;
  if (p.handRole !== undefined) return shared(context, hold, turn);
  const target: IAutoMovieMotionFrameTarget = {
    type: "site",
    entity: p.partner,
    site: p.region,
  };
  const mouth: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: MOUTH,
  })(0).position;
  const region: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target,
  })(0).position;
  const travel: number = AutoMovieEngineVector3.distance(mouth, region);
  // What the lean, the spine and the neck leave short, the legs close: the
  // knees sink toward a region below the standing mouth and the heels rise
  // toward one above it.
  const recourse: readonly ("rise" | "lower")[] =
    region.y < mouth.y ? ["lower"] : ["rise"];
  const phases: IAutoMovieMotionHumanPhases<KissInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: { type: "transport", reach: travel },
          event: false,
        },
        { name: "contact", length: hold, still: true },
        { name: "part", length: { type: "transport", reach: travel } },
      ],
      names: { contact: "ready", part: "relax" },
      ...(p.manner === undefined ? {} : { manner: p.manner }),
    });
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "head", point: "mouth" },
    target,
    align: "contact",
  };
  let head: IAutoMovieMotionHumanPreparedPart;
  try {
    head = AutoMovieMotionHumanTrunk.head(context, {
      phases,
      goal,
      start: "start",
      time: "contact",
      holdEnd: "part",
      end: "end",
      lean: true,
      recourse,
      ...(turn === 0 ? {} : { turn }),
    });
  } catch (error) {
    throw kissRegionRefusal(error, p.region);
  }
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "contact",
    parts: [head],
  };
}

/**
 * A shared hand kiss: the presenter's hand and the kisser's mouth meet on the
 * meeting's frame at its second.
 */
function shared(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
  hold: number,
  turn: number,
): IAutoMovieMotionHumanAuthoring.IPrepare {
  const p: IAutoMovieMotionHumanKiss.IParams = context.params;
  const side: AutoMovieHumanSide | undefined =
    p.region === "handBackLeft"
      ? "left"
      : p.region === "handBackRight"
        ? "right"
        : undefined;
  if (side === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "region",
      value: p.region,
      feasible: {
        kind: "alternatives",
        values: ["handBackLeft", "handBackRight"],
      },
      reason: "a hand kiss role presents or kisses the named back of a hand",
      fix: "name the hand the participants share",
    });
  const kisses: boolean = p.handRole === "kisser";
  const meeting: IAutoMovieMotionHumanMeeting.IShared =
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
  const role: IAutoMovieMotionHumanKiss.HandRole = p.handRole!;
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: meeting.frames[role]!,
  };
  const phases: IAutoMovieMotionHumanPhases<KissInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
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
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "contact",
    parts: [
      kisses
        ? AutoMovieMotionHumanTrunk.head(context, {
            phases,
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
          })
        : AutoMovieMotionHumanReach.arm(context, {
            phases,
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
          }),
    ],
  };
}

/**
 * The mouth of the performer, the point that travels.
 */
const MOUTH: IAutoMovieMotionFrameTarget = { type: "site", site: "mouth" };

/**
 * The regions a kiss turns the head for, so the noses stay clear.
 */
const TURNED: readonly IAutoMovieMotionHumanKiss.IParams["region"][] = [
  "cheekLeft",
  "cheekRight",
  "mouth",
];

/**
 * The kiss's instants.
 */
type KissInstant = "start" | "approach" | "contact" | "part" | "end";
