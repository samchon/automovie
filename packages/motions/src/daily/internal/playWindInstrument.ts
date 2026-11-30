import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlayWindInstrument,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";

/*
 * A held bugle is lifted, held with the mouthpiece at the lips and lowered. The
 * holding arm brings the instrument's mouthpiece socket onto the mouth, the
 * socket's outward axis into the lips within `PLAY_CONE`
 * (`AutoMovieMotionHumanReach.arm` with the held prop's point as the
 * effector), so the bell faces away along the reverse of the socket's axis;
 * the hand keeps its grip throughout and after (`AutoMovieMotionHumanCustody.carry`).
 * Yamaha's brass playing guide places the mouthpiece at the center of the lips
 * and shows the bell ahead of the player in its side view
 * (https://www.yamaha.com/en/musical_instrument_guide/trumpet/play/). The lift
 * is timed by the distance from the mouthpiece to the mouth unless authored,
 * and the lowering as long as the lift. Register this law explicitly to use
 * it.
 *
 * Events: `lift`, `atMouth`, `playEnd` and `relax` (at `playEnd`); the last
 * two bound the sustained playing pose.
 */
export const playWindInstrument: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPlayWindInstrument.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "playWindInstrument",
    interrupts: {},
    plan: act,
  });

/*
 * The playing pose's duration when the cue states none, seconds, read at the
 * performer's skill and scattered per performer and occurrence.
 */
const PLAY: IAutoMovieMotionHumanVariation.IRange = {
  key: "playWindInstrument.hold",
  novice: 1,
  elite: 1,
  unit: "s",
  source: {
    type: "provisional",
    missing:
      "how long a bugler holds the instrument at the lips for a short call, and its spread across players",
  },
  axis: "timing",
  scatter: [0.15, 0.08],
};

/*
 * The cone the mouthpiece's outward axis keeps about the lips' inward normal,
 * degrees: provisional, missing the spread of a bugler's playing angle.
 */
const PLAY_CONE: number = 10;

/*
 * A wind instrument's act: the arm lifts the held mouthpiece to the lips,
 * holds it there and lowers it, over the entered base, the grip kept.
 * Parameter context: The held prop, the hand and the timing.
 * Returns: The act.
 * When a time is negative or zero where it must be positive, or the held
 * prop declares no mouthpiece socket.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlayWindInstrument.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanPlayWindInstrument.IParams = context.params;
  const side: AutoMovieHumanSide = p.hand ?? "right";
  mouthpiece(context, p.prop);
  const delay: number = HumanBound.least("delay", p.delay ?? 0, 0, "s");
  const hold: IAutoMovieMotionHumanPhases.Length =
    p.hold === undefined
      ? { type: "range", range: PLAY }
      : HumanBound.above("hold", p.hold, 0, "s");
  // The lift's length: authored, or timed by how far the mouthpiece travels.
  const lift: IAutoMovieMotionHumanPhases.Length =
    p.prepare === undefined
      ? { type: "transport", reach: liftTravel(context, p.prop) }
      : HumanBound.above("prepare", p.prepare, 0, "s");
  const lower: IAutoMovieMotionHumanPhases.Length =
    p.retract === undefined
      ? lift
      : HumanBound.above("retract", p.retract, 0, "s");
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "wait", length: delay, still: true, event: false },
        { name: "lift", length: lift, fixed: p.prepare !== undefined },
        { name: "atMouth", length: hold, still: true },
        {
          name: "playEnd",
          length: lower,
          fixed: p.retract !== undefined || p.prepare !== undefined,
        },
      ],
      names: { playEnd: "relax" },
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "atMouth",
    parts: [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side,
        from: "lift",
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "held", prop: p.prop, site: "mouthpiece" },
              target: { type: "site", site: "mouth" },
              align: "contact",
              tolerance: {
                rotation: {
                  type: "cone",
                  axis: { x: 0, y: 1, z: 0 },
                  target: { x: 0, y: -1, z: 0 },
                  degrees: PLAY_CONE,
                },
              },
            },
            at: "atMouth",
            until: "playEnd",
          },
        ],
        back: "end",
      }),
      AutoMovieMotionHumanCustody.carry(context, {
        phases,
        prop: p.prop,
        sides: [side],
        from: "start",
        to: "end",
      }),
    ],
  };
}

/* Distance from the entered mouthpiece to the lips for the default lift. */
function liftTravel(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
): number {
  const socket: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "site", entity: prop, site: "mouthpiece" },
    seconds: 0,
  }).position;
  const lips: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "site", site: "mouth" },
    seconds: 0,
  }).position;
  return Math.hypot(lips.x - socket.x, lips.y - socket.y, lips.z - socket.z);
}

/*
 * The held prop's mouthpiece socket, refused when the prop declares none.
 */
function mouthpiece(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): IAutoMovieAffordance {
  const socket: IAutoMovieAffordance | undefined = context
    .prop(subject)
    .prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean =>
        a.id === "mouthpiece" && a.kind === "socket",
    );
  if (socket === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "point",
      value: "mouthpiece",
      reason: `${subject} needs a mouthpiece socket for this cue`,
      fix: "use an instrument that declares a mouthpiece socket, such as the bugle",
    });
  return socket;
}
