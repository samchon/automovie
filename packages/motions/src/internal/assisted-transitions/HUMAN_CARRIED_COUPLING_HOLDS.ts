import type { IAutoMovieMotionHumanCarried } from "@automovie/interface";
import type { Taken } from "./Taken";

/**
 * The borne region each bearer hand holds, left hand then right, from the
 * carries' common descriptions: piggyback, under the thighs; cradle, under
 * the back and the knees; over the shoulder, the borne right wrist;
 * supported, the wrist over the shoulders and the far hip; a waist lift face
 * to face, the facing hips; an overhead lift, the hips from below; a
 * shoulder ride, the shins; the armpit drag, under the arms; the collar drag,
 * the collar; the ankle drag, the ankles. A carry whose row turns the borne body to face the bearer (the
 * waist lift, the ankle drag) puts the borne body's right on the bearer's
 * left, so each hand holds the borne region of the other side. The hand
 * seats hold no borne region: their hands lock under it (US Army MD0001),
 * and the body rests on them. In the two-hand seat (§2-21) each bearer's
 * hand under the back clasps the other's wrist there and its hand under the
 * thighs the other's wrist under the seat; in the four-hand seat (§2-22)
 * each bearer's right hand grasps its own left wrist and its left hand the
 * other's right wrist, all under the seat. Null where the carry's own row
 * has no hold on that side.
 */
export const HUMAN_CARRIED_COUPLING_HOLDS: Readonly<
  Record<IAutoMovieMotionHumanCarried.Carry, Held>
> = {
  piggyback: ["thighOuterLeft", "thighOuterRight"],
  cradle: ["upperBack", "kneeRight"],
  overShoulder: [null, "wristRight"],
  supported: ["wristLeft", "hipRight"],
  supportedLeft: ["hipLeft", "wristRight"],
  waistLift: ["hipRight", "hipLeft"],
  overheadLift: ["hipLeft", "hipRight"],
  shoulders: ["shinLeft", "shinRight"],
  twoHandSeat: [
    { type: "bearer", role: "second", region: "wristRight", at: "lowerBack" },
    { type: "bearer", role: "second", region: "wristLeft", at: "seat" },
  ],
  twoHandSeatRight: [
    { type: "bearer", role: "bearer", region: "wristRight", at: "seat" },
    { type: "bearer", role: "bearer", region: "wristLeft", at: "lowerBack" },
  ],
  fourHandSeat: [
    { type: "bearer", role: "second", region: "wristRight", at: "seat" },
    { type: "own", region: "wristLeft", at: "seat" },
  ],
  fourHandSeatRight: [
    { type: "bearer", role: "bearer", region: "wristRight", at: "seat" },
    { type: "own", region: "wristLeft", at: "seat" },
  ],
  armpitDrag: ["ribsLeft", "ribsRight"],
  collarDrag: ["nape", "nape"],
  ankleDrag: ["calfRight", "calfLeft"],
};

/**
 * What a bearer's left and right hands take; null for a free hand.
 */
type Held = readonly [Taken | null, Taken | null];
