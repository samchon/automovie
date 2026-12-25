import { DESK_STAND_REFERENCE } from "../../../internal/microphone/DESK_STAND_REFERENCE";
import { LAVALIER_REFERENCE } from "../../../internal/microphone/LAVALIER_REFERENCE";

/** Synthetic construction inputs in metres for microphone specimens. */
export const MICROPHONE_INPUTS = {
  handheld: { kind: "handheld" },
  boomStand: {
    kind: "boomStand",
    lower: 0.025,
    upper: 0.019,
    leg: 0.016,
    hub: 0.25,
    overlap: 0.1,
    clip: 0.04,
    clipWidth: 0.03,
    tilt: 60,
  },
  straightStand: {
    kind: "straightStand",
    lower: 0.025,
    upper: 0.019,
    overlap: 0.08,
    baseHeight: 0.03,
    clip: 0.04,
    clipWidth: 0.03,
  },
  lavalier: { kind: "lavalier", ...LAVALIER_REFERENCE },
  deskStand: { kind: "deskStand", ...DESK_STAND_REFERENCE },
} as const;
