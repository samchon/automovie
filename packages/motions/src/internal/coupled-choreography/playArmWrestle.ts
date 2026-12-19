import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetMeeting,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanArmWrestle,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanMeeting } from "../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { performMutual } from "../layered-action/performMutual";

type Role = IAutoMovieMotionHumanArmWrestle.Role;
type Place = "first" | "second";
type Phase =
  | "approach"
  | "set"
  | "go"
  | "gain"
  | "yield"
  | "turn"
  | "pin"
  | "relax";
type Instant = Phase | "start" | "end";

/** Wrestle one arm of a seated pair: elbows planted, hands clasped, one pinned. */
export function playArmWrestle(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanArmWrestle.IParams>,
): ReturnType<typeof performMutual> {
  const { params, subject }: typeof context = context;
  const { role, partner, timing, surface, sway, pin }: typeof params = params;
  const other: Role = role === "winner" ? "loser" : "winner";
  const own: IAutoMovieMotionHumanArmWrestle.IParamsPad = params.pad ?? surface;
  const rival: IAutoMovieMotionHumanArmWrestle.IParamsPad =
    params.partnerPad ?? surface;
  // The loser is the first of both performers' casts.
  const place: Place = role === "loser" ? "first" : "second";
  const meeting: IAutoMovieMotionHumanMeeting.IShareArmWrestle = {
    kind: "armWrestle",
    roles: [
      {
        name: "first",
        subject: role === "loser" ? subject : partner,
        side: "right",
      },
      {
        name: "second",
        subject: role === "winner" ? subject : partner,
        side: "right",
      },
    ],
    elbows: {
      first: role === "loser" ? own : rival,
      second: role === "winner" ? own : rival,
    },
    over: params.table,
    surface,
  };
  const palm: IAutoMovieMotionFrameTarget =
    AutoMovieMotionHumanMeeting.share(meeting).frames[place]!;
  const timed: IAutoMovieMotionHumanAgreedRole<Phase, string> = {
    action: "armWrestleRole",
    props: {
      phases: [
        { name: "approach", length: timing.approach, event: false },
        { name: "set", length: timing.ready, fixed: true },
        // One sway to either side: its turns lie a quarter and three quarters in.
        {
          name: "go",
          length: { type: "part", of: timing.struggle, share: 0.25 },
          fixed: true,
        },
        {
          name: "gain",
          length: { type: "part", of: timing.struggle, share: 0.5 },
          fixed: true,
          event: false,
        },
        {
          name: "yield",
          length: { type: "part", of: timing.struggle, share: 0.25 },
          fixed: true,
          event: false,
        },
        { name: "turn", length: timing.press, fixed: true },
        { name: "pin", length: timing.hold, fixed: true },
        { name: "relax", length: timing.recover, fixed: true },
      ],
    },
  };

  return performMutual<Instant>(context, {
    family: "armWrestle",
    decisive: "pin",
    interrupts: {
      any: [
        { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    timing: {
      act: "armWrestle",
      role,
      roles: { loser: timed, winner: timed },
    },
    partners: [{ role: other, subject: partner }],
    limbs: [
      AutoMovieMotionHumanReach.arm<Instant>({
        side: "right",
        stages: [
          clasp(0, "set", "go"),
          ...(sway === 0
            ? [clasp(0, "go", "turn")]
            : [clasp(sway, "gain"), clasp(-sway, "yield"), clasp(0, "turn")]),
          clasp(pin, "pin", "relax"),
        ],
        back: "end",
        brace: {
          goal: {
            effector: { type: "elbow", side: "right" },
            target: elbow(place),
            align: "contact",
          },
          start: "set",
          end: "relax",
        },
        recourse: ["lean"],
        shape: "flat",
      }),
    ],
    effects: [
      AutoMovieMotionHumanMeeting.clasp<Instant>({
        partner,
        side: "right",
        start: "go",
        end: "relax",
      }),
    ],
  });

  /** The clasp tilted toward the loser's side about the line through both elbows. */
  function clasp(
    degrees: number,
    start: Instant,
    end?: Instant,
  ): IAutoMovieMotionHumanReach.IStage<Instant> {
    return {
      type: "goal",
      goal: {
        effector: { type: "hand", side: "right", surface: "palm" },
        target: {
          type: "turn",
          of: palm,
          from: elbow("first"),
          to: elbow("second"),
          degrees,
        },
        align: "frame",
      },
      start,
      ...(end === undefined ? {} : { end }),
    };
  }

  /** Where a performer's elbow is planted. */
  function elbow(role: Place): IAutoMovieMotionFrameTargetMeeting {
    return { type: "meeting", meeting, role, contact: "elbow" };
  }
}
