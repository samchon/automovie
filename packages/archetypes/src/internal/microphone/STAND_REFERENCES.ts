import { MICROPHONE_PUBLISHED } from "./MICROPHONE_PUBLISHED";

/**
 * The sizes of the two floor stands that no maker gives, metres and degrees. They are estimates
 * that an author can state over.
 */
const OWN = {
  boomStand: {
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
    lower: 0.025,
    upper: 0.019,
    overlap: 0.08,
    baseHeight: 0.03,
    clip: 0.04,
    clipWidth: 0.03,
  },
} as const;

/**
 * The two floor stands: `estimates` beside what the makers publish, and `parts`, every size that
 * either form of a stand can need. A stand with the other's top or foot takes that one's sizes for
 * it.
 */
export const STAND_REFERENCES = {
  estimates: OWN,
  parts: {
    boomStand: {
      ...OWN.straightStand,
      ...MICROPHONE_PUBLISHED.straightStand,
      ...OWN.boomStand,
      ...MICROPHONE_PUBLISHED.boomStand,
    },
    straightStand: {
      ...OWN.boomStand,
      ...MICROPHONE_PUBLISHED.boomStand,
      ...OWN.straightStand,
      ...MICROPHONE_PUBLISHED.straightStand,
    },
  },
} as const;
