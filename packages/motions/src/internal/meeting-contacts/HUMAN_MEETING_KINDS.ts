import type { IAutoMovieMotionHumanMeeting } from "@automovie/interface";

import { createHumanMeetingContactDwell } from "./createHumanMeetingContactDwell";
import { createHumanMeetingHand } from "./createHumanMeetingHand";

/** The contact geometry and timing policy for each authored meeting. */
export const HUMAN_MEETING_KINDS: Readonly<
  Record<IAutoMovieMotionHumanMeeting.Kind, IAutoMovieMotionHumanMeeting.IKind>
> = {
  handshake: {
    roles: [
      {
        name: "initiator",
        contact: createHumanMeetingHand("palm", "flat", "waist", "medial"),
      },
      {
        name: "responder",
        contact: createHumanMeetingHand("palm", "flat", "waist", "medial"),
      },
    ],
    timing: {
      width: 0.05,
      dwell: createHumanMeetingContactDwell("hold", "meeting.handshake.hold", 1.5, 2.5, {
        type: "provisional",
        missing:
          "a handshake's clasp duration by greeting experience, from video coding of greetings",
      }),
    },
    source:
      "palms clasped vertically at waist height between the two bodies, each turned toward the body's midline; equal share of both reaches; a pump of 25 mm about the clasp (provisional: the pump's amplitude, from motion capture of handshakes)",
    amplitude: 0.025,
  },
  highFive: {
    roles: [
      {
        name: "initiator",
        contact: createHumanMeetingHand("palm", "flat", "crown", "partner"),
      },
      {
        name: "responder",
        contact: createHumanMeetingHand("palm", "flat", "crown", "partner"),
      },
    ],
    timing: {
      width: 0.05,
      dwell: createHumanMeetingContactDwell("rebound", "meeting.highFive.contact", 0.08, 0.05, {
        type: "provisional",
        missing:
          "the palm-to-palm contact time of a high five, from high-speed video",
      }),
    },
    source:
      "raised open palms struck together above the head along the line between the bodies; the contact rebounds",
  },
  lowFive: {
    roles: [
      {
        name: "initiator",
        contact: createHumanMeetingHand("palm", "flat", "hip", "up"),
      },
      {
        name: "responder",
        contact: createHumanMeetingHand("palm", "flat", "hip", "down"),
      },
    ],
    timing: {
      width: 0.05,
      dwell: createHumanMeetingContactDwell("rebound", "meeting.lowFive.contact", 0.08, 0.05, {
        type: "provisional",
        missing:
          "the palm-to-palm contact time of a low five, from high-speed video",
      }),
    },
    source:
      "the initiator holds a palm up at hip height and the responder slaps down onto it; the contact rebounds",
  },
  fistBump: {
    roles: [
      {
        name: "initiator",
        contact: createHumanMeetingHand("fist", "fist", "chest", "partner"),
      },
      {
        name: "responder",
        contact: createHumanMeetingHand("fist", "fist", "chest", "partner"),
      },
    ],
    timing: {
      width: 0.05,
      dwell: createHumanMeetingContactDwell("rebound", "meeting.fistBump.contact", 0.1, 0.06, {
        type: "provisional",
        missing:
          "the knuckle contact time of a fist bump, from high-speed video",
      }),
    },
    source:
      "closed fists met knuckle to knuckle at chest height along the line between the bodies; the contact rebounds",
  },
  kissHand: {
    roles: [
      {
        name: "presenter",
        contact: createHumanMeetingHand("handBack", "flat", "chest", "partner"),
      },
      { name: "kisser", contact: { type: "site", region: "mouth" } },
    ],
    timing: {
      width: 0.05,
      dwell: createHumanMeetingContactDwell("hold", "meeting.kissHand.hold", 1.2, 0.8, {
        type: "provisional",
        missing:
          "the lip contact time of a hand kiss, from video coding of formal greetings",
      }),
    },
    source:
      "the presented hand held back up at chest height; the kisser bows from the hips to bring the lips onto it",
  },
  toast: {
    roles: [
      {
        name: "initiator",
        contact: createHumanMeetingHand("grip", "relaxed", "chest", "partner"),
      },
      {
        name: "responder",
        contact: createHumanMeetingHand("grip", "relaxed", "chest", "partner"),
      },
    ],
    timing: {
      width: 0.05,
      dwell: createHumanMeetingContactDwell("rebound", "meeting.toast.contact", 0.15, 0.1, {
        type: "provisional",
        missing:
          "the rim-to-rim contact time of a toast, from high-speed video",
      }),
    },
    source:
      "held glasses touched together at chest height between the bodies; the clink rebounds",
  },
  handover: {
    roles: [
      {
        name: "giver",
        contact: createHumanMeetingHand("grip", "relaxed", "waist", "down"),
      },
      {
        name: "receiver",
        contact: createHumanMeetingHand("palm", "flat", "waist", "up"),
      },
    ],
    timing: {
      width: 0.05,
      dwell: createHumanMeetingContactDwell("hold", "meeting.handover.hold", 0.6, 0.4, {
        type: "provisional",
        missing:
          "the both-hands holding time of a handover, from motion capture of object transfers",
      }),
    },
    source:
      "the object passed at waist height between the bodies, the receiver's palm up beneath the giver's grip; equal share of both reaches (Basili et al. 2009, handovers meet near the middle)",
  },
  relayPass: {
    roles: [
      {
        name: "incoming",
        contact: createHumanMeetingHand("grip", "relaxed", "waist", "down"),
      },
      {
        name: "outgoing",
        contact: createHumanMeetingHand("palm", "flat", "hip", "up"),
      },
    ],
    timing: {
      width: 0.05,
      dwell: createHumanMeetingContactDwell("hold", "meeting.relayPass.hold", 0.3, 0.15, {
        type: "provisional",
        missing:
          "the both-hands holding time of a relay baton exchange, from video of relay changeovers",
      }),
    },
    source:
      "the baton passed from the incoming runner's grip down onto the outgoing runner's palm, held up behind and below its shoulder, at hip height on the line between the runners (the upsweep and downsweep passes of relay coaching; provisional: the exchange's height and hold, from video of relay changeovers)",
  },
  backToBack: {
    roles: [
      { name: "first", contact: { type: "site", region: "upperBack" } },
      { name: "second", contact: { type: "site", region: "upperBack" } },
    ],
    timing: {
      width: 0.05,
      dwell: createHumanMeetingContactDwell("hold", "meeting.backToBack.hold", 3, 3, {
        type: "provisional",
        missing:
          "how long two seated people rest back to back, from video of the pose",
      }),
    },
    source:
      "two seated bodies' upper backs on the upright plane halfway between them, each leaning its share of the load onto the other (provisional: the contact's height and hold)",
  },
  armWrestle: {
    roles: [
      { name: "first", contact: createHumanMeetingHand("palm", "flat", "chest", "medial") },
      { name: "second", contact: createHumanMeetingHand("palm", "flat", "chest", "medial") },
    ],
    timing: {
      width: 0.05,
      dwell: createHumanMeetingContactDwell("hold", "meeting.armWrestle.hold", 0, 0, {
        type: "provisional",
        missing:
          "an authored dwell when the tabletop pose is held past its key",
      }),
    },
    source:
      "an authored palm-to-palm key on two seated bodies, with each elbow supported at its declared material point",
  },
};
