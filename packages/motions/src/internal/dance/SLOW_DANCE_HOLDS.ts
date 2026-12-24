import type { slowDance } from "./slowDance";

/** What each of the two lays on the other in a slow dance. */
export const SLOW_DANCE_HOLDS: Readonly<Record<"waistNeck" | "closeClasp", slowDance.IHolds>> = {
  /** The first one's palms on the small of the back; the second one's arms over the shoulders, the hands behind the neck. */
  waistNeck: {
    first: [
      { type: "hand", side: "right", on: "kidneyLeft" },
      { type: "hand", side: "left", on: "kidneyRight" },
    ],
    second: [
      { type: "forearm", side: "right", on: "shoulderLeft" },
      { type: "forearm", side: "left", on: "shoulderRight" },
      { type: "hand", side: "right", on: "nape" },
      { type: "hand", side: "left", on: "yoke" },
    ],
  },

  /** One pair of hands joined beside the shoulder; the other two on the back and on the shoulder. */
  closeClasp: {
    first: [
      { type: "hand", side: "right", on: "backLeft" },
      { type: "hand", side: "left", on: "palmRight", joined: true },
    ],
    second: [
      { type: "hand", side: "left", on: "shoulderRight" },
      { type: "hand", side: "right", on: "palmLeft", joined: true },
    ],
  },
};
