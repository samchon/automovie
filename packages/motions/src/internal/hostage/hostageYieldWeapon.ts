import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDisarm,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanMeeting } from "../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";

/**
 * Be disarmed: the armed forearm turns with the defender's lever, and the
 * hand opens as the defender takes the weapon.
 */
export function hostageYieldWeapon(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDisarm.IYield>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { partner, of, prop, armed } = context.params;
  const grip: ReturnType<typeof AutoMovieMotionHumanMeeting.wait> = AutoMovieMotionHumanMeeting.wait(
    context,
    { partner: of, event: "gripped", delay: 0 },
  );
  if (!grip.success) return grip;
  const taken: ReturnType<typeof AutoMovieMotionHumanMeeting.wait> = AutoMovieMotionHumanMeeting.wait(
    context,
    { partner: of, event: "taken", delay: 0 },
  );
  if (!taken.success) return taken;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"waiting" | "gripped" | "opening">> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        {
          name: "waiting",
          length: {
            type: "at",
            time: grip.value,
          },
          still: true,
          event: false,
        },
        {
          name: "gripped",
          length: {
            type: "at",
            time: taken.value,
          },
        },
        { name: "opening", length: 0.4, event: false },
      ],
    },
  );
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | "waiting" | "gripped" | "opening" | "end"> = clock.value;
  // `AutoMovieMotionHumanBase.entered` leaves a holding arm to custody, and
  // custody yields it to any action that drives the arm. Retain the entered
  // armed arm and hand joints here so the weapon stays in its carrying posture
  // during `waiting` before the forearm twists and `cede` relaxes the fingers.
  const armedSide: AutoMovieHumanSide = armed === "left" ? "left" : "right";
  const armChannel: AutoMovieMotionHumanChannel = `${armedSide}Arm`;
  const handChannel: AutoMovieMotionHumanChannel = `${armedSide}Hand`;
  const opening: number = phases.time("opening");
  const heldTracks: IAutoMovieMotionHumanPreparedJoint[] = [];
  if (context.entry.holds[armedSide] !== undefined) {
    for (const joint of context.entry.pose.joints) {
      const channel: AutoMovieMotionHumanChannel = motionHumanChannel(
        joint.bone,
      );
      if (channel !== armChannel && channel !== handChannel) continue;
      const trackEnd: number = channel === handChannel ? opening : phases.end;
      if (trackEnd <= 0) continue;
      heldTracks.push(
        prepareHumanJointTrack({
          bone: joint.bone,
          blend: "replace",
          start: 0,
          end: trackEnd,
          angles: [
            {
              type: "stop",
              time: 0,
              value: {
                x: joint.flexion ?? 0,
                y: joint.abduction ?? 0,
                z: joint.twist ?? 0,
              },
            },
          ],
        }),
      );
    }
  }
  return withContactWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, {
    interrupts: {},
    phases,
    base: { ...clock, value: AutoMovieMotionHumanBase.entered(context, { phases }) },
    parts: [
      ...(heldTracks.length === 0 ? [] : [prepareHumanPart({ tracks: heldTracks })]),
      AutoMovieMotionHumanPose.add(context, {
        phases,
        start: "gripped",
        end: "end",
        angles:
          armed === "left"
            ? { leftLowerArm: [0, 0, 70] }
            : { rightLowerArm: [0, 0, -70] },
      }),
      AutoMovieMotionHumanCustody.cede(context, {
        phases,
        prop,
        to: partner,
        time: "opening",
      }),
    ],
    decisive: "released",
  }), clock);
}
