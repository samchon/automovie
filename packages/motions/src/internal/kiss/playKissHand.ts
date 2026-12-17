import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhasesTravel,
} from "@automovie/interface";

import { AutoMovieMotionHumanMeeting } from "../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { performMutual } from "../layered-action/performMutual";
import { HUMAN_KISS_HOLD } from "./HUMAN_KISS_HOLD";
import { HUMAN_KISS_INTERRUPTS } from "./HUMAN_KISS_INTERRUPTS";
import { HUMAN_KISS_MOUTH } from "./HUMAN_KISS_MOUTH";
import type { KissPhase } from "./KissPhase";
import { bringMouth } from "./bringMouth";
import { timeKiss } from "./timeKiss";

/** Present the back of a hand, or bring the mouth to it, at one shared instant. */
export function playKissHand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
  role: IAutoMovieMotionHumanKiss.HandRole,
): ReturnType<typeof performMutual> {
  const p: IAutoMovieMotionHumanKiss.IParams = context.params;
  const side: AutoMovieHumanSide = p.region === "handBackLeft" ? "left" : "right";
  const other: IAutoMovieMotionHumanKiss.HandRole =
    role === "kisser" ? "presenter" : "kisser";
  const cast: Record<IAutoMovieMotionHumanKiss.HandRole, string> = {
    kisser: role === "kisser" ? context.subject : p.partner,
    presenter: role === "presenter" ? context.subject : p.partner,
  };
  const shared: IAutoMovieMotionHumanMeeting.IShared = AutoMovieMotionHumanMeeting.share({
    kind: "kissHand",
    roles: [
      { name: "presenter", subject: cast.presenter, side },
      { name: "kisser", subject: cast.kisser, side },
    ],
  });
  const kissed: IAutoMovieMotionFrameTarget = shared.frames.kisser!;
  const presented: IAutoMovieMotionFrameTarget = shared.frames.presenter!;
  const effector: IAutoMovieMotionHumanEffector = {
    type: "hand",
    side,
    surface: "handBack",
  };

  function timed(
    reach: IAutoMovieMotionHumanPhasesTravel,
  ): IAutoMovieMotionHumanAgreedRole<KissPhase, string> {
    return {
      action: "kiss",
      props: timeKiss(
        { type: "aimed", reach, target: shared.width },
        p.hold ?? HUMAN_KISS_HOLD,
      ),
    };
  }

  return performMutual<KissPhase | "start" | "end">(context, {
    family: "kiss",
    decisive: "contact",
    interrupts: HUMAN_KISS_INTERRUPTS,
    timing: {
      act: "kissHand",
      role,
      roles: {
        kisser: timed({ type: "frames", from: HUMAN_KISS_MOUTH, to: kissed }),
        presenter: timed(
          AutoMovieMotionHumanReach.travel({
            limb: `${side}Arm`,
            side,
            target: presented,
            effector,
          }),
        ),
      },
    },
    partners: [{ role: other, subject: p.partner }],
    ...(role === "kisser"
      ? { body: [bringMouth(p, kissed)] }
      : {
          limbs: [
            AutoMovieMotionHumanReach.arm<KissPhase | "start" | "end">({
              side,
              stages: [
                {
                  type: "goal",
                  goal: { effector, target: presented, align: "frame" },
                  start: "contact",
                  end: "part",
                  touch: true,
                },
              ],
              back: "end",
              shape: "flat",
            }),
          ],
        }),
  });
}
